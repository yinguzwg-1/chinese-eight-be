import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';
import { ApplyMatchDto } from './dto/apply-match.dto';
import { CreateMatchDto } from './dto/create-match.dto';
import { RevealContactDto } from './dto/reveal-contact.dto';
import { ReviewApplicationDto } from './dto/review-application.dto';

@Injectable()
export class MatchesService {
  constructor(private readonly db: DatabaseService) {}

  async create(dto: CreateMatchDto) {
    const userResult = await this.db.query(
      'select id, level from users where id = $1 and status = $2',
      [dto.creatorId, 'active'],
    );
    const creator = userResult.rows[0];
    if (!creator) {
      throw new NotFoundException('Creator not found');
    }

    const hasLocation = dto.latitude !== undefined && dto.longitude !== undefined;
    const publishedAt = dto.status === 'published' ? new Date() : null;

    const result = await this.db.query(
      `
      insert into games (
        creator_id, start_time, confirm_deadline, location_mode, location_text,
        location_point, allow_location_change, fee_mode, creator_level_snapshot,
        accept_beginners, smoking_rule, same_school_priority,
        wechat_verified_priority, wechat_confirm_required, expire_minutes,
        status, published_at
      )
      values (
        $1, $2, $3, $4, $5,
        case when $6::boolean then ST_SetSRID(ST_MakePoint($8::double precision, $7::double precision), 4326)::geography else null end,
        $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
      )
      returning *
      `,
      [
        dto.creatorId,
        dto.startTime,
        dto.confirmDeadline,
        dto.locationMode,
        dto.locationText ?? null,
        hasLocation,
        dto.latitude ?? null,
        dto.longitude ?? null,
        dto.allowLocationChange ?? true,
        dto.feeMode ?? 'aa',
        creator.level ?? 'beginner',
        dto.acceptBeginners ?? true,
        dto.smokingRule ?? 'no_smoking',
        dto.sameSchoolPriority ?? false,
        dto.wechatVerifiedPriority ?? true,
        dto.wechatConfirmRequired ?? true,
        dto.expireMinutes ?? 30,
        dto.status ?? 'draft',
        publishedAt,
      ],
    );

    return result.rows[0];
  }

  async listPublished(limit = 20, offset = 0) {
    const result = await this.db.query(
      `
      select g.*, u.nickname as creator_nickname, u.avatar_url as creator_avatar_url,
             u.level as creator_level, u.credit_score, u.games_completed,
             u.no_show_count, u.wechat_verified
      from games g
      join users u on g.creator_id = u.id
      where g.status = 'published'
        and g.start_time > now()
      order by g.start_time asc
      limit $1 offset $2
      `,
      [limit, offset],
    );

    return result.rows;
  }

  async findById(id: number) {
    const result = await this.db.query(
      `
      select g.*, u.nickname as creator_nickname, u.avatar_url as creator_avatar_url,
             u.level as creator_level, u.credit_score, u.games_completed,
             u.no_show_count, u.wechat_verified, u.degree, u.school
      from games g
      join users u on g.creator_id = u.id
      where g.id = $1
      `,
      [id],
    );

    const match = result.rows[0];
    if (!match) {
      throw new NotFoundException('Match not found');
    }
    return match;
  }

  async apply(matchId: number, dto: ApplyMatchDto) {
    const match = await this.findById(matchId);
    if (match.creator_id === dto.applicantId) {
      throw new BadRequestException('Creator cannot apply to own match');
    }
    if (match.status !== 'published') {
      throw new BadRequestException('Match is not open for applications');
    }

    const expireAt = new Date(Date.now() + 30 * 60 * 1000);
    const result = await this.db.query(
      `
      insert into game_applications (
        game_id, applicant_id, application_expire_at
      )
      values ($1, $2, $3)
      on conflict (game_id, applicant_id)
      do update set status = 'pending',
                    applied_at = now(),
                    application_expire_at = excluded.application_expire_at,
                    reject_reason = null
      returning *
      `,
      [matchId, dto.applicantId, expireAt],
    );

    return result.rows[0];
  }

  async listApplications(matchId: number, creatorId: number) {
    await this.assertCreator(matchId, creatorId);

    const result = await this.db.query(
      `
      select ga.*, u.nickname, u.avatar_url, u.level, u.credit_score,
             u.games_completed, u.no_show_count, u.wechat_verified,
             u.degree, u.school
      from game_applications ga
      join users u on u.id = ga.applicant_id
      where ga.game_id = $1
      order by ga.applied_at asc
      `,
      [matchId],
    );

    return result.rows;
  }

  async reviewApplication(applicationId: number, dto: ReviewApplicationDto) {
    return this.db.transaction(async (client) => {
      const app = await this.getApplicationForUpdate(client, applicationId);
      const match = await this.getMatchForUpdate(client, Number(app.game_id));
      if (Number(match.creator_id) !== dto.creatorId) {
        throw new ForbiddenException('Only creator can review applications');
      }
      if (app.status !== 'pending') {
        throw new BadRequestException('Application is not pending');
      }

      if (dto.status === 'rejected') {
        const result = await client.query(
          `
          update game_applications
          set status = 'rejected',
              responded_at = now(),
              reject_reason = $2
          where id = $1
          returning *
          `,
          [applicationId, dto.rejectReason ?? null],
        );
        return result.rows[0];
      }

      const dueAt = new Date(
        Date.now() + Number(match.expire_minutes ?? 30) * 60 * 1000,
      );
      const approved = await client.query(
        `
        update game_applications
        set status = 'approved',
            responded_at = now(),
            wechat_confirm_due_at = $2
        where id = $1
        returning *
        `,
        [applicationId, dueAt],
      );

      await client.query(
        `
        update games
        set status = 'matched',
            matched_user_id = $2,
            matched_at = now(),
            updated_at = now()
        where id = $1
        `,
        [match.id, app.applicant_id],
      );

      await client.query(
        `
        update game_applications
        set status = 'rejected',
            responded_at = now(),
            reject_reason = '已有申请通过'
        where game_id = $1
          and id != $2
          and status = 'pending'
        `,
        [match.id, applicationId],
      );

      return approved.rows[0];
    });
  }

  async currentForUser(userId: number) {
    const result = await this.db.query(
      `
      select g.*, ga.status as application_status,
             case
               when g.creator_id = $1 then partner.nickname
               else creator.nickname
             end as partner_name
      from games g
      left join game_applications ga on ga.game_id = g.id and ga.status = 'approved'
      left join users creator on creator.id = g.creator_id
      left join users partner on partner.id = g.matched_user_id
      where (g.creator_id = $1 or g.matched_user_id = $1)
        and g.status in ('matched', 'wechat_confirmed', 'in_progress')
      order by g.start_time asc
      limit 1
      `,
      [userId],
    );

    return result.rows[0] ?? null;
  }

  async revealContact(matchId: number, dto: RevealContactDto) {
    const canReveal = await this.canRevealContact(matchId, dto.viewerId, dto.targetId);
    if (!canReveal) {
      throw new ForbiddenException('Contact is only visible after approval');
    }

    const result = await this.db.query(
      `
      insert into contact_reveals (
        game_id, viewer_id, target_id, reveal_type, expires_at
      )
      values ($1, $2, $3, $4, now() + interval '7 days')
      on conflict (game_id, viewer_id, target_id, reveal_type)
      do update set revealed_at = now(),
                    expires_at = excluded.expires_at
      returning *
      `,
      [matchId, dto.viewerId, dto.targetId, dto.revealType ?? 'wechat'],
    );

    const user = await this.db.query(
      `
      select id, nickname, wechat_id, phone
      from users
      where id = $1
      `,
      [dto.targetId],
    );

    return {
      reveal: result.rows[0],
      contact: user.rows[0],
    };
  }

  private async assertCreator(matchId: number, creatorId: number) {
    const result = await this.db.query(
      'select creator_id from games where id = $1',
      [matchId],
    );
    const match = result.rows[0];
    if (!match) {
      throw new NotFoundException('Match not found');
    }
    if (Number(match.creator_id) !== creatorId) {
      throw new ForbiddenException('Only creator can view applications');
    }
  }

  private async getApplicationForUpdate(client: PoolClient, applicationId: number) {
    const result = await client.query(
      'select * from game_applications where id = $1 for update',
      [applicationId],
    );
    const app = result.rows[0];
    if (!app) {
      throw new NotFoundException('Application not found');
    }
    return app;
  }

  private async getMatchForUpdate(client: PoolClient, matchId: number) {
    const result = await client.query(
      'select * from games where id = $1 for update',
      [matchId],
    );
    const match = result.rows[0];
    if (!match) {
      throw new NotFoundException('Match not found');
    }
    return match;
  }

  private async canRevealContact(
    matchId: number,
    viewerId: number,
    targetId: number,
  ) {
    const result = await this.db.query(
      `
      select 1
      from games g
      where g.id = $1
        and g.status in ('matched', 'wechat_confirmed', 'in_progress', 'completed')
        and (
          (g.creator_id = $2 and g.matched_user_id = $3)
          or (g.creator_id = $3 and g.matched_user_id = $2)
        )
      limit 1
      `,
      [matchId, viewerId, targetId],
    );

    return (result.rowCount ?? 0) > 0;
  }
}

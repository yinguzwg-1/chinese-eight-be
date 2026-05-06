import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { WechatLoginDto } from './dto/wechat-login.dto';

interface WechatSession {
  openid: string;
  session_key: string;
  unionid?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async wechatLogin(dto: WechatLoginDto) {
    const session = await this.code2Session(dto.code);
    const user = await this.upsertUser(session, dto);
    const token = this.jwt.sign({ sub: user.id, openid: session.openid });
    return { token, user: this.toUserResponse(user) };
  }

  async validateUser(userId: number) {
    const result = await this.db.query(
      'select * from users where id = $1 and status = $2',
      [userId, 'active'],
    );
    return result.rows[0] ? this.toUserResponse(result.rows[0]) : null;
  }

  private async code2Session(code: string): Promise<WechatSession> {
    const appId = this.config.get<string>('WX_APPID');
    const appSecret = this.config.get<string>('WX_SECRET');

    if (!appId || !appSecret) {
      return {
        openid: `dev_openid_${code.slice(-8)}`,
        session_key: 'dev_session_key',
      };
    }

    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.errcode) {
      throw new UnauthorizedException(`微信登录失败: ${data.errmsg}`);
    }

    return {
      openid: data.openid,
      session_key: data.session_key,
      unionid: data.unionid,
    };
  }

  private async upsertUser(session: WechatSession, dto: WechatLoginDto) {
    const result = await this.db.query(
      `
      insert into users (wx_openid, wx_unionid, nickname, avatar_url, gender, level, agreed_terms)
      values ($1, $2, $3, $4, $5, $6, true)
      on conflict (wx_openid)
      do update set
        wx_unionid = coalesce(excluded.wx_unionid, users.wx_unionid),
        nickname = coalesce(excluded.nickname, users.nickname),
        avatar_url = coalesce(excluded.avatar_url, users.avatar_url),
        updated_at = now()
      returning *
      `,
      [
        session.openid,
        session.unionid ?? null,
        dto.nickname ?? null,
        dto.avatarUrl ?? null,
        'unknown',
        'beginner',
      ],
    );

    return result.rows[0];
  }

  private toUserResponse(row: any) {
    return {
      id: row.id,
      wxOpenid: row.wx_openid,
      nickname: row.nickname,
      avatarUrl: row.avatar_url,
      gender: row.gender,
      genderVisible: row.gender_visible,
      level: row.level,
      degree: row.degree,
      school: row.school,
      major: row.major,
      schoolVisible: row.school_visible,
      smoking: row.smoking,
      preferredAreas: row.preferred_areas || [],
      preferredTimes: row.preferred_times || [],
      wechatId: row.wechat_id,
      wechatVerified: row.wechat_verified,
      phone: row.phone,
      creditScore: row.credit_score,
      gamesCompleted: row.games_completed,
      noShowCount: row.no_show_count,
      locationChangeCount: row.location_change_count,
      lastLocationCity: row.last_location_city,
      profileComplete: row.profile_complete,
      agreedTerms: row.agreed_terms,
      status: row.status,
    };
  }
}

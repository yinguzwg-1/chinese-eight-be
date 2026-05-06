import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApplyMatchDto } from './dto/apply-match.dto';
import { CreateMatchDto } from './dto/create-match.dto';
import { RevealContactDto } from './dto/reveal-contact.dto';
import { ReviewApplicationDto } from './dto/review-application.dto';
import { MatchesService } from './matches.service';

@Controller('matches')
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  @Post()
  create(@Body() dto: CreateMatchDto) {
    return this.matches.create(dto);
  }

  @Get()
  listPublished(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.matches.listPublished(
      limit ? Number(limit) : 20,
      offset ? Number(offset) : 0,
    );
  }

  @Get('current')
  currentForUser(@Query('userId') userId: string) {
    return this.matches.currentForUser(Number(userId));
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.matches.findById(Number(id));
  }

  @Post(':id/applications')
  apply(@Param('id') id: string, @Body() dto: ApplyMatchDto) {
    return this.matches.apply(Number(id), dto);
  }

  @Get(':id/applications')
  listApplications(@Param('id') id: string, @Query('creatorId') creatorId: string) {
    return this.matches.listApplications(Number(id), Number(creatorId));
  }

  @Post('applications/:applicationId/review')
  reviewApplication(
    @Param('applicationId') applicationId: string,
    @Body() dto: ReviewApplicationDto,
  ) {
    return this.matches.reviewApplication(Number(applicationId), dto);
  }

  @Post(':id/contact-reveals')
  revealContact(@Param('id') id: string, @Body() dto: RevealContactDto) {
    return this.matches.revealContact(Number(id), dto);
  }
}

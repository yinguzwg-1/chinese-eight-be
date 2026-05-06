import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpsertUserDto } from './dto/upsert-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post('wechat')
  upsertByWechat(@Body() dto: UpsertUserDto) {
    return this.users.upsertByWechat(dto);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.users.findById(Number(id));
  }

  @Patch(':id/profile')
  updateProfile(@Param('id') id: string, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(Number(id), dto);
  }

  @Get(':id/nearby')
  nearbyUsers(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.users.nearbyUsers(Number(id), limit ? Number(limit) : 20);
  }
}

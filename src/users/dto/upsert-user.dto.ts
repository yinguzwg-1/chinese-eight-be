import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Gender, UserLevel } from '../../common/types';

export class UpsertUserDto {
  @IsString()
  @MaxLength(64)
  wxOpenid!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  wxUnionid?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  nickname?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsIn(['unknown', 'male', 'female'])
  gender?: Gender;

  @IsOptional()
  @IsBoolean()
  genderVisible?: boolean;

  @IsOptional()
  @IsIn(['beginner', 'intermediate', 'advanced'])
  level?: UserLevel;
}

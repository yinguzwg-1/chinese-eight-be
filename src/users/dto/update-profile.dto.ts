import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Gender, SmokingPreference, UserLevel } from '../../common/types';

export class UpdateProfileDto {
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

  @IsOptional()
  @IsString()
  @MaxLength(20)
  degree?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  school?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  major?: string;

  @IsOptional()
  @IsBoolean()
  schoolVisible?: boolean;

  @IsOptional()
  @IsIn(['never', 'sometimes', 'often'])
  smoking?: SmokingPreference;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredAreas?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredTimes?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(64)
  wechatId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  city?: string;
}

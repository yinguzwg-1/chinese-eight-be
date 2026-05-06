import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { FeeMode, LocationMode, SmokingRule } from '../../common/types';

export class CreateMatchDto {
  @IsNumber()
  creatorId!: number;

  @IsDateString()
  startTime!: string;

  @IsDateString()
  confirmDeadline!: string;

  @IsIn(['specified', 'area', 'negotiable'])
  locationMode!: LocationMode;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  locationText?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsBoolean()
  allowLocationChange?: boolean;

  @IsOptional()
  @IsIn(['aa', 'creator_pay'])
  feeMode?: FeeMode;

  @IsOptional()
  @IsBoolean()
  acceptBeginners?: boolean;

  @IsOptional()
  @IsIn(['no_smoking', 'smoking'])
  smokingRule?: SmokingRule;

  @IsOptional()
  @IsBoolean()
  sameSchoolPriority?: boolean;

  @IsOptional()
  @IsBoolean()
  wechatVerifiedPriority?: boolean;

  @IsOptional()
  @IsBoolean()
  wechatConfirmRequired?: boolean;

  @IsOptional()
  @IsNumber()
  expireMinutes?: number;

  @IsOptional()
  @IsIn(['draft', 'published'])
  status?: 'draft' | 'published';
}

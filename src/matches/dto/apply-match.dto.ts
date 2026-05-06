import { IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class ApplyMatchDto {
  @IsNumber()
  applicantId!: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  message?: string;
}

import { IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewApplicationDto {
  @IsNumber()
  creatorId!: number;

  @IsIn(['approved', 'rejected'])
  status!: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  rejectReason?: string;
}

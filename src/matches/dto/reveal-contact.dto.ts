import { IsIn, IsNumber, IsOptional } from 'class-validator';

export class RevealContactDto {
  @IsNumber()
  viewerId!: number;

  @IsNumber()
  targetId!: number;

  @IsOptional()
  @IsIn(['wechat', 'phone'])
  revealType?: 'wechat' | 'phone';
}

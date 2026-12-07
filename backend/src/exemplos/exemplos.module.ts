import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ExemplosController } from './exemplos.controller';
import { ExemplosService } from './exemplos.service';

@Module({
  imports: [AuthModule],
  controllers: [ExemplosController],
  providers: [ExemplosService],
})
export class ExemplosModule {}

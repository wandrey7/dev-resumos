import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ConteudosController } from './conteudos.controller';
import { ConteudosService } from './conteudos.service';

@Module({
  imports: [AuthModule],
  controllers: [ConteudosController],
  providers: [ConteudosService],
})
export class ConteudosModule {}

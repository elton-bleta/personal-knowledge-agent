import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { QueryModule } from './query/query.module';

@Module({
  imports: [
    ConfigModule.forRoot(), // loads .env
    DatabaseModule,
    IngestionModule,
    QueryModule,
  ],
})
export class AppModule {}

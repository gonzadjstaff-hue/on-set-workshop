import { Module } from '@nestjs/common';
import { ReceiptStorage } from './receipt-storage.js';

@Module({
  providers: [ReceiptStorage],
  exports: [ReceiptStorage],
})
export class StorageModule {}

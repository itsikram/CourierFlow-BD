import { IsString, IsNumber, IsOptional, IsDecimal, Min, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({ example: 'Rahim Ahmed', description: 'Customer full name' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiProperty({ example: '+8801712345678', description: 'Customer phone number' })
  @IsString()
  @IsNotEmpty()
  customerPhone: string;

  @ApiProperty({ example: 'House 15, Road 3, Dhanmondi, Dhaka', description: 'Customer address' })
  @IsString()
  @IsNotEmpty()
  customerAddress: string;

  @ApiPropertyOptional({ example: 'Dhaka', description: 'District' })
  @IsString()
  @IsOptional()
  customerDistrict?: string;

  @ApiPropertyOptional({ example: 'Dhanmondi', description: 'Area/Zone' })
  @IsString()
  @IsOptional()
  customerArea?: string;

  @ApiProperty({ example: 'Premium Cotton T-Shirt', description: 'Product name' })
  @IsString()
  @IsNotEmpty()
  productName: string;

  @ApiPropertyOptional({ example: 2, description: 'Quantity', default: 1 })
  @IsNumber()
  @Min(1)
  @IsOptional()
  quantity?: number;

  @ApiPropertyOptional({ example: 600.00, description: 'Product price per unit' })
  @IsDecimal()
  @IsOptional()
  productPrice?: number;

  @ApiProperty({ example: 1200.00, description: 'Total COD amount' })
  @IsDecimal()
  @Min(1)
  codAmount: number;

  @ApiPropertyOptional({ example: 'Please call before delivery', description: 'Additional notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}

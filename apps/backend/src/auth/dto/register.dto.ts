import { IsEmail, IsString, MinLength, IsOptional, IsPhoneNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({
    example: 'seller@example.com',
    description: 'Email address for the account',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @ApiProperty({
    example: 'password123',
    description: 'Account password',
    minLength: 6,
  })
  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  password: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'Full name of the seller',
  })
  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  name: string;

  @ApiPropertyOptional({
    example: '+8801712345678',
    description: 'Phone number (Bangladesh format)',
  })
  @IsOptional()
  @IsPhoneNumber('BD', { message: 'Please provide a valid Bangladesh phone number' })
  phone?: string;

  @ApiProperty({
    example: 'My Fashion Shop',
    description: 'Name of the shop/business',
  })
  @IsString()
  @MinLength(2, { message: 'Shop name must be at least 2 characters' })
  shopName: string;

  @ApiPropertyOptional({
    example: 'STARTER',
    description: 'Subscription plan (STARTER, GROWTH, PRO)',
    enum: ['STARTER', 'GROWTH', 'PRO'],
  })
  @IsOptional()
  @IsString()
  plan?: string;
}

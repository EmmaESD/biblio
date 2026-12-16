import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type {
  Member,
  MemberWithLoanCount,
  MemberWithLoans,
} from '@projet/shared';
import { CreateMemberDto } from './dto/create-member.dto';
import { MemberFiltersDto } from './dto/member-filters.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { MembersService } from './members.service';

@Controller('members')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  findAll(@Query() filters: MemberFiltersDto): Promise<MemberWithLoanCount[]> {
    return this.membersService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<MemberWithLoans> {
    return this.membersService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateMemberDto): Promise<Member> {
    return this.membersService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMemberDto,
  ): Promise<Member> {
    return this.membersService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.membersService.remove(id);
  }
}

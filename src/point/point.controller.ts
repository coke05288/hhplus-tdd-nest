import { Body, Controller, Get, Param, Patch, ValidationPipe, ParseIntPipe } from "@nestjs/common";
import { PointHistory, TransactionType, UserPoint } from "./point.model";
import { UserPointTable } from "src/database/userpoint.table";
import { PointHistoryTable } from "src/database/pointhistory.table";
import { PointBody as PointDto } from "./point.dto";
import { PointService } from "./point.service";

@Controller('/point')
export class PointController {

    constructor(
        private readonly service: PointService,
    ) {}

    /**
     * 특정 유저의 포인트를 조회
     */
    @Get(':id')
    async getPointById(@Param('id', ParseIntPipe) id: number): Promise<UserPoint> {
        return await this.service.getPointById(id)
    }

    /**
     * 특정 유저의 포인트 충전/이용 내역을 조회
     */
    @Get(':id/histories')
    async history(@Param('id', ParseIntPipe) id: number): Promise<PointHistory[]> {
        return await this.service.getPointHistoryById(id);
    }

    /**
     * 특정 유저의 포인트를 충전
     */
    @Patch(':id/charge')
    async charge(
        @Param('id', ParseIntPipe) id: number,
        @Body(ValidationPipe) pointDto: PointDto,
    ): Promise<UserPoint> {
        return await this.service.chargePointById(id, pointDto.amount);
    }

    /**
     * 특정 유저의 포인트를 사용
     */
    @Patch(':id/use')
    async use(
        @Param('id', ParseIntPipe) id: number,
        @Body(ValidationPipe) pointDto: PointDto,
    ): Promise<UserPoint> {
        return await this.service.usePointById(id, pointDto.amount);
    }
}
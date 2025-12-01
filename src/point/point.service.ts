import { Injectable, BadRequestException } from "@nestjs/common";
import { UserPointTable } from "src/database/userpoint.table";
import { PointHistoryTable } from "src/database/pointhistory.table";
import { UserPoint } from "./point.model";

@Injectable()
export class PointService {
    constructor(
        private readonly userDb: UserPointTable,
        private readonly historyDb: PointHistoryTable,
    ) {}

    /**
     * 사용자 ID로 포인트 조회
     */
    async getPointById(userId: number): Promise<UserPoint> {
        try {
            const userPoint = await this.userDb.selectById(userId);
            return userPoint;
        } catch (error) {
            if(error.message === '올바르지 않은 ID 값 입니다.'){
                throw new BadRequestException(error.message);
            }
            throw error;
        }
    }
}
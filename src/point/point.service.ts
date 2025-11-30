import { Injectable } from "@nestjs/common";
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
     * TODO: 사용자 포인트 조회 기능 구현
     * TDD Red 단계: 테스트가 실패하도록 최소한의 구현만 추가
     */
    async getPoint(userId: number): Promise<UserPoint> {
        throw new Error('Not implemented yet');
    }
}
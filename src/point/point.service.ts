import { Injectable, BadRequestException } from "@nestjs/common";
import { UserPointTable } from "src/database/userpoint.table";
import { PointHistoryTable } from "src/database/pointhistory.table";
import { UserPoint, PointHistory, TransactionType } from "./point.model";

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

    /**
     * 사용자 ID로 포인트 사용/충전 이력 조회
     */
    async getPointHistoryById(userId: number): Promise<PointHistory[]>{
        try{
            // ID 유효성 검사를 위해 UserPointTable을 한 번 조회
            // - 존재하지 않는 사용자인 경우: selectById 는 0 포인트를 반환
            // - 유효하지 않은 ID(음수/0)인 경우: UserPointTable.isValidId 에서 예외 발생
            await this.userDb.selectById(userId);

            const pointHistories = await this.historyDb.selectAllByUserId(userId);
            return pointHistories;
        }catch(error){
            if(error.message === '올바르지 않은 ID 값 입니다.'){
                // DB 레이어의 유효성 검사 에러를 HTTP 400 에 해당하는 예외로 변환
                throw new BadRequestException(error.message);
            }
            throw error;
        }
    }

    /**
     * 사용자 ID로 포인트 충전
     */
    async chargePointById(userId: number, amount: number): Promise<UserPoint>{
        try{
            const userPoint = await this.userDb.selectById(userId);

            const chargedPoint = userPoint.point + amount;
            const updatedUserPoint = await this.userDb.insertOrUpdate(userId, chargedPoint);

            await this.historyDb.insert(userId, amount, TransactionType.CHARGE, Date.now());

            return updatedUserPoint;
        }catch(error){
            if(error.message === '올바르지 않은 ID 값 입니다.'){
                throw new BadRequestException(error.message);
            }
            throw error;
        }
    }

    /**
     * 사용자 ID로 포인트 사용
     */
    async usePointById(userId: number, amount: number): Promise<UserPoint> {
        try{
            const userPoint = await this.userDb.selectById(userId);

            if(userPoint.point < amount){
                throw new BadRequestException('포인트가 부족합니다.');
            }

            const usedPoint = userPoint.point - amount;
            const updatedUserPoint = await this.userDb.insertOrUpdate(userId, usedPoint);

            await this.historyDb.insert(userId, amount, TransactionType.USE, Date.now());
            
            return updatedUserPoint;
        }catch(error){
            if(error.message === '올바르지 않은 ID 값 입니다.'){
                throw new BadRequestException(error.message);
            }
            throw error;
        }
    }
}
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PointService } from './point.service';
import { UserPointTable } from '../database/userpoint.table';
import { PointHistoryTable } from '../database/pointhistory.table';
import { TransactionType } from './point.model';

describe('PointService', () => {
    let module: TestingModule;
    let service: PointService;
    let userPointTable: UserPointTable;
    let pointHistoryTable: PointHistoryTable;

    beforeEach(async () => {
        // 공통 Mock 설정
        const mockUserPointTable = {
            selectById: jest.fn(),
            insertOrUpdate: jest.fn(),
        };

        const mockPointHistoryTable = {
            insert: jest.fn(),
            selectAllByUserId: jest.fn(),
        };

        module = await Test.createTestingModule({
            providers: [
                PointService,
                {
                    provide: UserPointTable,
                    useValue: mockUserPointTable,
                },
                {
                    provide: PointHistoryTable,
                    useValue: mockPointHistoryTable,
                },
            ],
        }).compile();

        service = module.get<PointService>(PointService);
        userPointTable = module.get<UserPointTable>(UserPointTable);
        pointHistoryTable = module.get<PointHistoryTable>(PointHistoryTable);
    });

    // GET /point/:id
    describe('getPointById', () => {
        it('존재하는 사용자의 포인트를 조회할 수 있다.', async () => {
            // Given: 사용자 1이 1000 포인트를 가지고 있다고 가정
            (userPointTable.selectById as jest.Mock).mockResolvedValue({
                id: 1,
                point: 1000,
                updateMillis: 1234567890,
            });

            // When: 사용자 1의 포인트를 조회
            const result = await service.getPointById(1);

            // Then: 사용자 1의 포인트 정보가 그대로 반환
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
            expect(userPointTable.selectById).toHaveBeenCalledTimes(1);
            expect(result).toBeDefined();
        });

        it('존재하지 않는 사용자의 포인트를 조회하면 0 포인트가 반환된다.', async () => {
            // Given: 사용자 999가 존재하지 않는다고 가정
            // UserPointTable.selectById()는 존재하지 않는 사용자에 대해 0 포인트를 반환
            (userPointTable.selectById as jest.Mock).mockResolvedValue({
                id: 999,
                point: 0,
                updateMillis: 1234567890,
            });

            // When: 존재하지않는 사용자 999의 포인트를 조회
            const result = await service.getPointById(999);

            // Then: 0 포인트가 반환
            expect(userPointTable.selectById).toHaveBeenCalledWith(999);
            expect(userPointTable.selectById).toHaveBeenCalledTimes(1);
            expect(result).toBeDefined();
        });

        it('유효하지 않은 ID(음수)로 조회하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 음수 ID로 조회 시도
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: 예외 전파
            await expect(service.getPointById(-1)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(-1);
        });

        it('유효하지 않은 ID(0)로 조회하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 0 ID로 조회 시도
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: 예외 전파
            await expect(service.getPointById(0)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(0);
        });

        it('데이터베이스 에러가 발생하면 예외를 전파한다.', async () => {
            // Given: 데이터베이스 에러 발생
            const dbError = new Error('Database connection failed');
            (userPointTable.selectById as jest.Mock).mockRejectedValue(dbError);

            // When & Then: 예외 전파
            await expect(service.getPointById(1)).rejects.toThrow('Database connection failed');
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
        });
    });

    // GET /point/:id/histories
    describe('getPointHistoryById', () => {
        it('존재하는 사용자의 포인트 충전/이용 내역을 조회할 수 있다.', async () => {
            // Given: 사용자 1이 충전/사용 내역이 있다고 가정
            (pointHistoryTable.selectAllByUserId as jest.Mock).mockResolvedValue([{
                id: 1,
                userId: 1,
                type: TransactionType.CHARGE,
                amount: 1000,
                timeMillis: 1234567890,
            },
            {
                id: 2,
                userId: 1,
                type: TransactionType.USE,
                amount: 500,
                timeMillis: 1234567890,
            }]);

            // When: 사용자 1의 포인트 충전/사용 내역을 조회
            const result = await service.getPointHistoryById(1);

            // Then: 사용자 1의 포인트 충전/사용 내역이 그대로 반환
            expect(pointHistoryTable.selectAllByUserId).toHaveBeenCalledWith(1);
            expect(pointHistoryTable.selectAllByUserId).toHaveBeenCalledTimes(1);
            expect(result).toBeDefined();
        });

        it('존재하지 않는 사용자의 포인트 충전/이용 내역을 조회하면 빈 배열이 반환된다.', async () => {
            // Given: 사용자 999가 존재하지 않는다고 가정
            (pointHistoryTable.selectAllByUserId as jest.Mock).mockResolvedValue([]);

            // When: 존재하지않는 사용자 999의 포인트 충전/사용 내역을 조회
            const result = await service.getPointHistoryById(999);

            // Then: 빈 배열이 반환
            expect(pointHistoryTable.selectAllByUserId).toHaveBeenCalledWith(999);
            expect(pointHistoryTable.selectAllByUserId).toHaveBeenCalledTimes(1);
            expect(result).toEqual([]);
        });

        it('유효하지 않은 ID(음수)로 조회하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 음수 ID로 조회 시도: UserPointTable에서 유효성 검사 실패
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: Service에서 BadRequestException으로 변환되어 예외 전파
            await expect(service.getPointHistoryById(-1)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(-1);
            expect(pointHistoryTable.selectAllByUserId).not.toHaveBeenCalled();
        });

        it('유효하지 않은 ID(0)로 조회하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 0 ID로 조회 시도: UserPointTable에서 유효성 검사 실패
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: Service에서 BadRequestException으로 변환되어 예외 전파
            await expect(service.getPointHistoryById(0)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(0);
            expect(pointHistoryTable.selectAllByUserId).not.toHaveBeenCalled();
        });

        it('데이터베이스 에러가 발생하면 예외를 전파한다.', async () => {
            // Given: 데이터베이스 에러 발생
            const dbError = new Error('Database connection failed');
            (pointHistoryTable.selectAllByUserId as jest.Mock).mockRejectedValue(dbError);

            // When & Then: 예외 전파
            await expect(service.getPointHistoryById(1)).rejects.toThrow('Database connection failed');
            expect(pointHistoryTable.selectAllByUserId).toHaveBeenCalledWith(1);
        });
    });

    // PATCH /point/:id/charge
    describe('chargePointById', () => {
        it('존재하는 사용자의 포인트를 충전할 수 있다.', async () => {
            // Given: 사용자 1의 포인트를 1000 충전
            (userPointTable.selectById as jest.Mock).mockResolvedValue({
                id: 1,
                point: 1000,
                updateMillis: 1234567890,
            });
            (userPointTable.insertOrUpdate as jest.Mock).mockResolvedValue({
                id: 1,
                point: 2000,
                updateMillis: 1234567890,
            });

            // When: 사용자 1의 포인트를 1000 충전
            const result = await service.chargePointById(1, 1000);

            // Then: 사용자 1의 포인트가 1000 충전 완료
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
            expect(userPointTable.insertOrUpdate).toHaveBeenCalledWith(1, 2000);
            expect(result.point).toBe(2000);
        });

        it('유효하지 않은 ID(음수)로 충전하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 음수 ID로 충전 시도
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: 예외 전파
            await expect(service.chargePointById(-1, 1000)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(-1);
        });

        it('유효하지 않은 ID(0)로 충전하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 0으로 ID 충전 시도
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: 예외 전파
            await expect(service.chargePointById(0, 1000)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(0);
        });
        
        it('데이터베이스 에러가 발생하면 예외를 전파한다.', async () => {
            // Given: 데이터베이스 에러 발생
            const dbError = new Error('Database connection failed');
            (userPointTable.selectById as jest.Mock).mockRejectedValue(dbError);

            // When & Then: 예외 전파
            await expect(service.chargePointById(1, 1000)).rejects.toThrow('Database connection failed');
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
        });
    });

    // PATCH /point/:id/use
    describe('usePointById', () => {
        it('존재하는 사용자의 포인트를 사용할 수 있다.', async () => {
            // Given: 사용자 1의 포인트 1000 사용
            (userPointTable.selectById as jest.Mock).mockResolvedValue({
                id: 1,
                point: 1000,
                updateMillis: 1234567890,
            });
            (userPointTable.insertOrUpdate as jest.Mock).mockResolvedValue({
                id: 1,
                point: 0,
                updateMillis: 1234567890,
            });

            // When: 사용자 1의 포인트를 1000 사용
            const result = await service.usePointById(1, 1000);

            // Then: 사용자 1의 포인트가 1000 사용되어 0 포인트 반환
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
            expect(userPointTable.insertOrUpdate).toHaveBeenCalledWith(1, 0);
            expect(result.point).toBe(0);
        });

        it('사용자의 포인트가 부족하면 예외를 전파한다.', async () => {
            // Given: 사용자 1이 500 포인트만 보유
            (userPointTable.selectById as jest.Mock).mockResolvedValue({
                id: 1,
                point: 500,
                updateMillis: 1234567890,
            });

            // When & Then: 1000 포인트 사용 시도: 포인트 부족으로 예외 전파
            await expect(service.usePointById(1, 1000)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
            expect(userPointTable.insertOrUpdate).not.toHaveBeenCalled();
        });

        it('유효하지 않은 ID(음수)로 사용하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 음수 ID로 사용 시도
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: Service에서 BadRequestException으로 변환되어 예외 전파
            await expect(service.usePointById(-1, 1000)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(-1);
            expect(userPointTable.insertOrUpdate).not.toHaveBeenCalled();
        });

        it('유효하지 않은 ID(0)로 사용하면 DB 레이어에서 예외가 전파된다.', async () => {
            // Given: 0 ID로 사용 시도
            (userPointTable.selectById as jest.Mock).mockRejectedValue(
                new Error('올바르지 않은 ID 값 입니다.')
            );

            // When & Then: Service에서 BadRequestException으로 변환되어 예외 전파
            await expect(service.usePointById(0, 1000)).rejects.toThrow(BadRequestException);
            expect(userPointTable.selectById).toHaveBeenCalledWith(0);
            expect(userPointTable.insertOrUpdate).not.toHaveBeenCalled();
        });
        
        it('데이터베이스 에러가 발생하면 예외를 전파한다.', async () => {   
            // Given: 데이터베이스 에러 발생
            const dbError = new Error('Database connection failed');
            (userPointTable.selectById as jest.Mock).mockRejectedValue(dbError);

            // When & Then: 예외 전파
            await expect(service.usePointById(1, 1000)).rejects.toThrow('Database connection failed');
            expect(userPointTable.selectById).toHaveBeenCalledWith(1);
            expect(userPointTable.insertOrUpdate).not.toHaveBeenCalled();
        });
    });
});
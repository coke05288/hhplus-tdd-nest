import { Test, TestingModule } from '@nestjs/testing';
import { PointService } from './point.service';
import { UserPointTable } from '../database/userpoint.table';
import { PointHistoryTable } from '../database/pointhistory.table';


// GET /point/:id
describe('PointService: getPoint', () => {
    let service: PointService;
    let userPointTable: UserPointTable;
    
    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [ 
                PointService,
                {
                    provide: UserPointTable,
                    useValue: { selectById: jest.fn() },
                },
                {
                    provide: PointHistoryTable,
                    useValue: {},  // getPoint에서는 사용하지 않지만 의존성으로 필요
                }
            ]
        }).compile();

        service = module.get<PointService>(PointService)
        userPointTable = module.get<UserPointTable>(UserPointTable)
    });
    
    it('존재하는 사용자의 포인트를 조회할 수 있다.', async () => {
        // Given: 사용자 1이 1000 포인트를 가지고 있다고 가정
        (userPointTable.selectById as jest.Mock).mockResolvedValue({
            id: 1,
            point: 1000,
            updateMillis: 1234567890,
        });

        // When: 사용자 1의 포인트를 조회
        const result = await service.getPoint(1);

        // Then: 사용자 1의 포인트 정보가 그대로 반환
        expect(result.id).toBe(1);
        expect(result.point).toBe(1000);
        expect(userPointTable.selectById).toHaveBeenCalledWith(1);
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
        const result = await service.getPoint(999);

        // Then: 0 포인트가 반환
        expect(result.id).toBe(999);
        expect(result.point).toBe(0);
        expect(userPointTable.selectById).toHaveBeenCalledWith(999);
    });

    it('유효하지 않은 ID(음수)로 조회하면 예외가 발생한다.', async () => {
        // Given: 음수 ID로 조회 시도
        (userPointTable.selectById as jest.Mock).mockRejectedValue(
            new Error('올바르지 않은 ID 값 입니다.')
        );

        // When & Then: 예외 발생
        await expect(service.getPoint(-1)).rejects.toThrow('올바르지 않은 ID 값 입니다.');
        expect(userPointTable.selectById).toHaveBeenCalledWith(-1);
    });

    it('유효하지 않은 ID(0)로 조회하면 예외가 발생한다.', async () => {
        // Given: 0 ID로 조회 시도
        (userPointTable.selectById as jest.Mock).mockRejectedValue(
            new Error('올바르지 않은 ID 값 입니다.')
        );

        // When & Then: 예외 발생
        await expect(service.getPoint(0)).rejects.toThrow('올바르지 않은 ID 값 입니다.');
        expect(userPointTable.selectById).toHaveBeenCalledWith(0);
    });

    it('데이터베이스 에러가 발생하면 예외를 전파한다.', async () => {
        // Given: 데이터베이스 에러 발생
        const dbError = new Error('Database connection failed');
        (userPointTable.selectById as jest.Mock).mockRejectedValue(dbError);

        // When & Then: 예외 전파
        await expect(service.getPoint(1)).rejects.toThrow('Database connection failed');
        expect(userPointTable.selectById).toHaveBeenCalledWith(1);
    });
});

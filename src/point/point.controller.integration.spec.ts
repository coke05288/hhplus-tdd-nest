import { INestApplication } from "@nestjs/common";
import { UserPointTable } from "../database/userpoint.table";
import { PointModule } from "./point.module";
import { Test, TestingModule } from "@nestjs/testing";
import * as request from 'supertest';

describe('PointController (통합테스트)', () => {
    let app: INestApplication;
    let userPointTable: UserPointTable;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            imports: [PointModule],
        }).compile();

        app = module.createNestApplication();
        await app.init();

        userPointTable = module.get<UserPointTable>(UserPointTable);
    });

    afterEach(async () => {
        await app.close();
    })

    describe('GET /point/:id', () => {
        it('(통합)존재하는 사용자의 포인트를 조회할 수 있다.', async () => {
            // Given: 실제 데이터 저장
            await userPointTable.insertOrUpdate(1, 1000);
            
            // When: 사용자 1의 포인트를 조회(HTTP GET 요청)
            const response = await request(app.getHttpServer())
            .get('/point/1')
            .expect(200);
            
            // Then: 사용자 1의 포인트 정보를 반환
            expect(response.body).toHaveProperty('id', 1);
            expect(response.body).toHaveProperty('point', 1000);
            expect(response.body).toHaveProperty('updateMillis', expect.any(Number));
        });

        it('(통합)존재하지 않는 사용자의 포인트를 조회하면 0 포인트가 반환된다.', async () => {
            // When: 존재하지 않는 사용자 999의 포인트를 조회(HTTP GET 요청)
            const response = await request(app.getHttpServer())
            .get('/point/999')
            .expect(200);

            // Then: 0 포인트 반환
            expect(response.body).toHaveProperty('id', 999);
            expect(response.body).toHaveProperty('point', 0);
        });

        it('(통합)유효하지 않는 ID(음수)는 400 에러를 반환한다.', async () => {
            // When: 유효하지 않은 ID(음수)로 포인트를 조회(HTTP GET 요청)
            const response = await request(app.getHttpServer())
            .get('/point/-1')
            .expect(400);

            // Then: 에러 반환
            expect(response.body).toHaveProperty('message');
        });
    });
});
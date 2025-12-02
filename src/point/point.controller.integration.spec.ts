import { INestApplication } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import * as request from "supertest";

import { UserPointTable } from "../database/userpoint.table";
import { PointHistoryTable } from "../database/pointhistory.table";
import { PointModule } from "./point.module";
import { TransactionType } from "./point.model";

describe('PointController (통합테스트)', () => {
    let app: INestApplication;
    let userPointTable: UserPointTable;
    let pointHistoryTable: PointHistoryTable;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            imports: [PointModule],
        }).compile();

        app = module.createNestApplication();
        await app.init();

        userPointTable = module.get<UserPointTable>(UserPointTable);
        pointHistoryTable = module.get<PointHistoryTable>(PointHistoryTable);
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

    describe('GET /point/:id/histories', () => {
        it('(통합)존재하는 사용자의 포인트 충전/이용 내역을 조회할 수 있다.', async () => {
            // Given: 사용자 1의 포인트 및 히스토리 데이터 저장
            await userPointTable.insertOrUpdate(1, 1000);
            await pointHistoryTable.insert(1, 1000, TransactionType.CHARGE, Date.now());
            await pointHistoryTable.insert(1, 500, TransactionType.USE, Date.now());

            // When: 사용자 1의 포인트 히스토리를 조회(HTTP GET 요청)
            const response = await request(app.getHttpServer())
                .get("/point/1/histories")
                .expect(200);

            // Then: 포인트 히스토리 2건이 반환
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);
            expect(response.body[0]).toHaveProperty("userId", 1);
        });

        it("(통합)존재하지 않는 사용자의 포인트 히스토리를 조회하면 빈 배열이 반환된다.", async () => {
            // When: 존재하지 않는 사용자 999의 포인트 히스토리 조회
            const response = await request(app.getHttpServer())
                .get("/point/999/histories")
                .expect(200);

            // Then: 빈 배열 반환
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it("(통합)유효하지 않은 ID(음수)는 400 에러를 반환한다.", async () => {
            // When: 음수 ID로 포인트 히스토리 조회
            const response = await request(app.getHttpServer())
                .get("/point/-1/histories")
                .expect(400);

            // Then: 에러 메시지 포함
            expect(response.body).toHaveProperty("message");
        });
    });

    describe("PATCH /point/:id/charge", () => {
        it("(통합)존재하는 사용자의 포인트를 충전할 수 있다.", async () => {
            // Given: 사용자 1의 초기 포인트 0 (기본값)

            // When: 사용자 1의 포인트를 1000 충전
            const response = await request(app.getHttpServer())
                .patch("/point/1/charge")
                .send({ amount: 1000 })
                .expect(200);

            // Then: 응답으로 1000 포인트 반환
            expect(response.body).toHaveProperty("id", 1);
            expect(response.body).toHaveProperty("point", 1000);
        });

        it("(통합)유효하지 않은 ID(음수)로 충전하면 400 에러를 반환한다.", async () => {
            const response = await request(app.getHttpServer())
                .patch("/point/-1/charge")
                .send({ amount: 1000 })
                .expect(400);

            expect(response.body).toHaveProperty("message");
        });

        it("(통합)유효하지 않은 ID(0)로 충전하면 400 에러를 반환한다.", async () => {
            const response = await request(app.getHttpServer())
                .patch("/point/0/charge")
                .send({ amount: 1000 })
                .expect(400);

            expect(response.body).toHaveProperty("message");
        });
    });

    describe("PATCH /point/:id/use", () => {
        it("(통합)존재하는 사용자의 포인트를 사용할 수 있다.", async () => {
            // Given: 사용자 1이 1000 포인트를 보유
            await userPointTable.insertOrUpdate(1, 1000);

            // When: 1000 포인트 사용
            const response = await request(app.getHttpServer())
                .patch("/point/1/use")
                .send({ amount: 1000 })
                .expect(200);

            // Then: 남은 포인트는 0
            expect(response.body).toHaveProperty("id", 1);
            expect(response.body).toHaveProperty("point", 0);
        });

        it("(통합)포인트가 부족하면 400 에러를 반환한다.", async () => {
            // Given: 사용자 1이 500 포인트만 보유
            await userPointTable.insertOrUpdate(1, 500);

            // When: 1000 포인트 사용 시도
            const response = await request(app.getHttpServer())
                .patch("/point/1/use")
                .send({ amount: 1000 })
                .expect(400);

            // Then: 에러 메시지 포함
            expect(response.body).toHaveProperty("message");
        });

        it("(통합)유효하지 않은 ID(음수)로 사용하면 400 에러를 반환한다.", async () => {
            const response = await request(app.getHttpServer())
                .patch("/point/-1/use")
                .send({ amount: 1000 })
                .expect(400);

            expect(response.body).toHaveProperty("message");
        });

        it("(통합)유효하지 않은 ID(0)로 사용하면 400 에러를 반환한다.", async () => {
            const response = await request(app.getHttpServer())
                .patch("/point/0/use")
                .send({ amount: 1000 })
                .expect(400);

            expect(response.body).toHaveProperty("message");
        });
    });
});
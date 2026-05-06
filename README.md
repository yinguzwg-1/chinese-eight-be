# 火箭橙 Server

NestJS + PostgreSQL 服务端，连接本机 `rocket_orange` 数据库。

## 启动

```bash
cp .env.example .env
npm install
npm run start:dev
```

默认服务地址：

```text
http://localhost:3000/api
```

## 环境变量

```text
PORT=3000
DATABASE_URL=postgres://seer-26030672@127.0.0.1:5432/rocket_orange
```

## 已实现接口

- `GET /api/health`
- `POST /api/users/wechat`
- `GET /api/users/:id`
- `PATCH /api/users/:id/profile`
- `GET /api/users/:id/nearby`
- `POST /api/matches`
- `GET /api/matches`
- `GET /api/matches/current?userId=1`
- `GET /api/matches/:id`
- `POST /api/matches/:id/applications`
- `GET /api/matches/:id/applications?creatorId=1`
- `POST /api/matches/applications/:applicationId/review`
- `POST /api/matches/:id/contact-reveals`

## 说明

当前版本是业务骨架，暂未接入微信 `code2Session`、订阅消息发送和真实鉴权。小程序端联调前，可以先用 `POST /api/users/wechat` 传入 `wxOpenid` 创建本地用户。

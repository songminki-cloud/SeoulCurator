# 검색엔진에 넣을 사이트

구글 Programmable Search의 **검색할 사이트** 목록이다. 아래를 그대로 붙여넣는다.

## 왜 전체 웹이 아닌가

`programmablesearchengine.google.com`의 **전체 웹 검색** 토글이 신규 엔진에서 비활성
상태다 (2026-07-31 확인). 켤 수 없으므로 사이트를 지정한다.

**결과적으로 더 낫다.** 우리가 찾는 것은 두 가지뿐이다.

1. **언론 보도** — 무엇이 열리는지 알려준다. 날짜·장소·가격이 구체적이고 협찬 오염이
   블로그보다 덜하다 (`DECISIONS.md` D-17).
2. **공연장·복합몰·예매처 공식 페이지** — 사실을 확정할 계층 1–3 소스다. 발견과 확정을
   한 번에 끝낼 수 있다.

전체 웹을 열면 팝업 큐레이션 사이트가 결과를 채우는데, 그건 403이라 읽지도 못하고
읽어서도 안 된다 (`D-16`).

## 붙여넣을 목록

콘솔의 **검색할 사이트 → 추가**에서 한 줄씩 넣는다. 형식은 `도메인/*`이다.

### 언론

```
www.hankyung.com/*
www.mk.co.kr/*
www.sedaily.com/*
www.edaily.co.kr/*
www.fnnews.com/*
news.mt.co.kr/*
biz.heraldcorp.com/*
www.etnews.com/*
zdnet.co.kr/*
www.inews24.com/*
www.newsis.com/*
www.yna.co.kr/*
www.news1.kr/*
www.chosun.com/*
www.donga.com/*
www.joongang.co.kr/*
www.khan.co.kr/*
www.seoul.co.kr/*
www.dt.co.kr/*
www.asiae.co.kr/*
www.ajunews.com/*
www.insight.co.kr/*
www.venturesquare.net/*
```

### 공연장·복합몰 공식

```
www.thehyundai.com/*
www.lotteworld.com/*
www.coex.co.kr/*
www.ddp.or.kr/*
www.sac.or.kr/*
www.sejongpac.or.kr/*
www.sfac.or.kr/*
sema.seoul.go.kr/*
www.mmca.go.kr/*
www.leeum.org/*
www.dmuseum.org/*
```

### 예매처 (계층 3)

```
tickets.interpark.com/*
ticket.yes24.com/*
ticket.melon.com/*
```

## 목록을 고치는 기준

- **결과가 안 나오면 언론을 늘린다.** 도메인 추가는 쿼터를 쓰지 않는다.
- **잡음이 많으면 그 매체를 뺀다.** 어드민 발견 화면이 어느 도메인에서 왔는지 보여준다.
- 팝업 큐레이션 사이트(`popply.co.kr`, `popga.co.kr`, `dayforyou.com`)는 **넣지 않는다.**
  읽을 수 없고(403), 남의 큐레이션을 옮기는 것은 이 제품이 하는 일이 아니다.

## 전체 웹 검색이 나중에 열리면

토글이 활성화되면 켜도 된다. 켜면 위 사이트들은 우선 노출 대상이 되고 나머지 웹도
함께 검색된다. 코드는 바뀌지 않는다 — `discovery` 모듈은 어느 쪽이든 같은 모양의
결과를 받는다.

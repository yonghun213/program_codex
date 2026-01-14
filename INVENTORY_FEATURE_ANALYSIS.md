# Weekly Inventory.xlsx 분석 및 기존 시스템 매핑 계획

## 1. Excel 파일 구조 분석

### 1.1 시트 구성 (총 34개 시트)

| 시트 유형 | 시트명 | 행/열 | 목적 |
|-----------|--------|-------|------|
| **마스터 데이터** | MasterSheet | 186/18 | 식재료 마스터 (환율 포함) |
| **마스터 데이터** | CK | 419/14 | CK 코드별 아이템 목록 |
| **마스터 데이터** | MasterSheet (2) | 344/18 | 마스터 백업/확장 |
| **재고 관리** | INVENTORY | 142/37 | 주간 재고 추적 (핵심) |
| **판매 분석** | SALES MIX | 121/9 | 메뉴별 판매량/비율 |
| **원가 분석** | COSTING SUMMARY | 96/13 | 원가 요약 |
| **원가 상세** | COSTING | 1075/20 | 메뉴별 상세 원가 |
| **매뉴얼** | Sample, Popcorn Chicken 등 27개 | 70-84행 | 메뉴별 조리 매뉴얼 |

### 1.2 핵심 시트 상세 분석

#### INVENTORY 시트 (재고 관리 핵심)
```
컬럼 구조:
- CODE: 식재료 코드
- PART: 식재료명
- Inventory 관련 컬럼들 (37개):
  - 기초재고 (Beginning)
  - 입고 (Receiving)
  - 사용량 (Usage)
  - 기말재고 (Ending)
  - 차이 (Variance)
```

#### SALES MIX 시트 (판매 분석)
```
컬럼 구조:
- STORE: 매장명 (PURI)
- PERIOD: 기간 (1-4 January)
- CODE: 메뉴 코드 (A001, A002...)
- Menu name: 메뉴 영문명
- PRICE: 가격
- D/I, T/O: Dine-In / Take-Out 판매량
- SALES: 매출액
- Contribution: 기여율
```

#### COSTING 시트 (원가 상세)
```
컬럼 구조:
- MENU CODE: 메뉴 코드
- Menu name: 메뉴명
- VAT, PRICE: 부가세, 가격
- COGS (D/I, T/O): 원가
- COGS %: 원가율
- Sales Volume: 판매량
- INGREDIENTS: 식재료 상세
  - CODE: 식재료 코드
  - INGREDIENTS NAME: 식재료명
  - WEIGHT: 중량
  - Unit: 단위
  - U/P: 단가
  - COGS: 원가
  - USAGE: 사용량
```

#### Manual 시트들 (조리 매뉴얼)
```
공통 구조:
- Manual(Kitchen): 헤더
- CODE: 메뉴 코드
- Picture: 이미지 영역
- Ingredients 테이블:
  - CODE Categ: 카테고리 코드
  - CODE: 식재료 코드
  - Ingredients (Korean/English): 식재료명
  - Weight: 중량
  - Unit: 단위
  - U/P: 단가
  - COST: 원가
- DINE-IN COST / T/O COST: 총 원가
```

---

## 2. 기존 시스템 (test-repo) 구조

### 2.1 관련 데이터 모델

#### 식재료 관련
| 모델 | 용도 | 핵심 필드 |
|------|------|-----------|
| `IngredientMaster` | 식재료 마스터 | category, koreanName, englishName, unit, yieldRate |
| `IngredientTemplate` | 국가별 가격 템플릿 | name, country, storeIds |
| `IngredientTemplateItem` | 템플릿별 가격 | price, currency, quantity |

#### 매뉴얼 관련
| 모델 | 용도 | 핵심 필드 |
|------|------|-----------|
| `ManualGroup` | 매뉴얼 그룹 | name, templateId, currency |
| `MenuManual` | 메뉴 매뉴얼 | name, koreanName, sellingPrice, yield |
| `ManualIngredient` | 매뉴얼 재료 | quantity, unit, section |
| `ManualCostVersion` | 원가 버전 | totalCost, costPerUnit |
| `ManualCostLine` | 원가 라인 | unitPrice, quantity, lineCost |

---

## 3. 데이터 매핑 관계

### 3.1 Excel → 기존 시스템 매핑

| Excel 데이터 | 기존 모델 | 매핑 방식 |
|--------------|-----------|-----------|
| MasterSheet 식재료 | `IngredientMaster` | CODE → id, ITEM → englishName |
| COSTING 가격 | `IngredientTemplateItem` | U/P → price |
| Manual 시트 | `MenuManual` | 메뉴명 → name, 재료 → ManualIngredient |
| SALES MIX | **신규 필요** | 판매 데이터 저장 모델 필요 |
| INVENTORY | **신규 필요** | 재고 관리 모델 필요 |

### 3.2 신규 추가 필요 모델

```prisma
// 1. 매장별 재고 관리
model StoreInventory {
  id              String   @id @default(cuid())
  storeId         String   // 매장 ID
  ingredientId    String   // 식재료 ID
  periodStart     DateTime // 기간 시작
  periodEnd       DateTime // 기간 종료
  beginningQty    Float    // 기초 재고
  receivedQty     Float    // 입고량
  theoreticalUsage Float   // 이론 사용량 (POS 기반)
  actualUsage     Float    // 실제 사용량
  endingQty       Float    // 기말 재고
  variance        Float    // 차이 (Loss)
  variancePercent Float    // 차이율
  unit            String
  status          String   @default("DRAFT") // DRAFT, CONFIRMED
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

// 2. 입고 기록
model InventoryReceiving {
  id              String   @id @default(cuid())
  storeId         String
  ingredientId    String
  quantity        Float
  unit            String
  receivedDate    DateTime
  invoiceNumber   String?
  vendorId        String?
  unitPrice       Float?
  totalPrice      Float?
  status          String   @default("PENDING") // PENDING, CONFIRMED
  confirmedAt     DateTime?
  confirmedBy     String?
  createdAt       DateTime @default(now())
}

// 3. 재고 실사
model InventoryCount {
  id              String   @id @default(cuid())
  storeId         String
  ingredientId    String
  countDate       DateTime
  countedQty      Float
  unit            String
  countedBy       String
  notes           String?
  createdAt       DateTime @default(now())
}

// 4. 판매 데이터 (POS 연동)
model SalesRecord {
  id              String   @id @default(cuid())
  storeId         String
  menuId          String   // MenuManual ID
  saleDate        DateTime
  channelType     String   // DINE_IN, TAKE_OUT
  quantity        Int
  unitPrice       Float
  totalAmount     Float
  createdAt       DateTime @default(now())
}

// 5. 메뉴-POS 연결 (Menu Linking)
model MenuPOSMapping {
  id              String   @id @default(cuid())
  menuManualId    String   // MenuManual ID
  posMenuCode     String   // POS 시스템의 메뉴 코드
  posMenuName     String   // POS 시스템의 메뉴명
  storeId         String?  // 매장별 다를 수 있음
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
}

// 6. 재고 이력 (Carryover 포함)
model InventoryHistory {
  id              String   @id @default(cuid())
  storeId         String
  ingredientId    String
  actionType      String   // CARRYOVER, ADJUSTMENT, COUNT, RECEIVE
  previousQty     Float
  changeQty       Float
  newQty          Float
  reason          String?
  changedBy       String
  createdAt       DateTime @default(now())
}
```

---

## 4. 기능 개발 계획 (Q&A 요건 기반)

### Phase 1: 데이터 구조 확장 (1주)

1. **스키마 확장**
   - 위 신규 모델 추가
   - 마이그레이션 생성 및 적용

2. **기존 데이터 연동**
   - `IngredientMaster` ↔ `StoreInventory` 연결
   - `MenuManual` ↔ `SalesRecord` 연결
   - `Store` 모델에 재고 관련 관계 추가

### Phase 2: 재고 관리 기본 기능 (2주)

1. **재고 입력/조회 UI**
   - 기초 재고 입력
   - 입고 등록 (2단계 프로세스: 입력 → 미리보기 → 확정)
   - 실사 재고 입력

2. **주차별 이관 (Carryover)**
   - 이전 주차 마감 → 다음 주차 기초 자동 이관
   - 수동 조정 가능

### Phase 3: POS 연동 및 이론 소모량 계산 (2주)

1. **메뉴 링킹**
   - POS 메뉴 ↔ 조리 매뉴얼 매핑 UI
   - 매장별 다른 매핑 지원

2. **이론 소모량 계산**
   ```
   Total Usage = Σ(Menu Sales × Recipe Usage per Menu)
   Consumed Units = Total Usage / Product Capacity
   ```

3. **판매 데이터 입력/가져오기**
   - 수동 입력
   - Excel 업로드
   - (향후) POS API 연동

### Phase 4: 분석 및 리포트 (1주)

1. **차이 분석 (Variance)**
   ```
   실제 사용량 = 기초 재고 + 입고 - 기말 재고
   차이(Loss) = 실제 사용량 - 이론 소모량
   ```

2. **리포트**
   - 식재료별 사용량/차이 리포트
   - 메뉴별 판매 통계
   - 원가율 분석

### Phase 5: 복구 및 관리 기능 (1주)

1. **롤백 기능**
   - 전체 단계 복구 (키워드 인증)
   - 선택 항목 복구
   - 개별 아이템 수정

2. **감사 로그**
   - 모든 변경 이력 기록
   - `AuditLog` 활용

---

## 5. 데이터 흐름도

```
[Excel 데이터]                    [기존 시스템]
     │                                 │
     ├─ MasterSheet ────────────► IngredientMaster
     │                                 │
     ├─ Manual 시트들 ──────────► MenuManual + ManualIngredient
     │                                 │
     ├─ COSTING ────────────────► IngredientTemplateItem (가격)
     │                                 │
     └─ INVENTORY ──────────────► [신규] StoreInventory
                                       │
                                       ▼
[신규 기능]                       ┌─────────────────┐
     │                           │  재고 관리 모듈  │
     ├─ 입고 관리 ──────────────►│                 │
     ├─ 실사 입력 ──────────────►│  StoreInventory │
     ├─ 주차별 이관 ─────────────►│  + Receiving    │
     │                           │  + Count        │
     │                           └────────┬────────┘
     │                                    │
     ▼                                    ▼
┌─────────────────┐              ┌─────────────────┐
│  POS 연동 모듈   │              │   분석 모듈     │
│                 │              │                 │
│  SalesRecord    │──────────────►  차이 분석      │
│  MenuPOSMapping │              │  리포트 생성    │
└─────────────────┘              └─────────────────┘
```

---

## 6. 추가 질문 사항

제공해주신 Q&A를 바탕으로 대부분의 요건을 파악했습니다. 추가로 확인이 필요한 사항:

### 6.1 데이터 관련
1. **환율 관리**: MasterSheet에 `1$ = 16340` 환율이 있는데, 이 환율을 시스템에서 관리해야 하나요? (FXRate 모델 활용?)

2. **제품 용량 기준**: Pricing 카테고리의 "제품 용량"이 현재 `IngredientTemplateItem.quantity`를 의미하는 것인가요?

### 6.2 기능 관련
3. **다중 매장**: 현재 인도네시아 PURI 매장 데이터인데, 향후 다른 국가/매장도 같은 구조로 관리할 예정인가요?

4. **POS 시스템**: 현재 사용 중인 POS 시스템이 있나요? API 연동이 가능한가요, 아니면 수동 입력/Excel 업로드 방식으로 진행하나요?

5. **권한 관리**: 재고 관리 기능에 대한 권한은 어떻게 설정하나요? (예: 입고 확정은 관리자만?)

### 6.3 우선순위
6. **MVP 범위**: 전체 기능 중 가장 먼저 필요한 핵심 기능은 무엇인가요?
   - 재고 입력/조회
   - 입고 관리
   - 이론 소모량 계산
   - 차이 분석

---

## 7. 결론

**Excel 파일의 목적**: 
- 인도네시아 매장(PURI)의 주간 재고 관리 및 원가 분석 도구
- 메뉴별 조리 매뉴얼과 식재료 원가 관리
- 판매 데이터 기반 재고 소모량 추적

**기존 시스템과의 연결성**:
- ✅ 식재료 마스터: `IngredientMaster` 활용 가능
- ✅ 매뉴얼: `MenuManual`, `ManualIngredient` 활용 가능
- ✅ 가격 관리: `IngredientTemplateItem` 활용 가능
- ⚠️ 재고 관리: 신규 모델 추가 필요
- ⚠️ 판매 데이터: 신규 모델 추가 필요
- ⚠️ POS 연동: 신규 모델 추가 필요

**확장 방향**:
기존 시스템의 매뉴얼/식재료 구조를 그대로 활용하면서, 재고 관리 모듈을 추가하는 방식으로 확장하면 됩니다.

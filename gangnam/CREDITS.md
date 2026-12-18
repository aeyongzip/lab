# 강남역 08:17 · 오늘도 강남 V12

에용.zip의 PC용 웹게임입니다. 지형, 사거리, 회사와 상점의 위치, 교통, 운행 안내와 대사는 게임을 위해 각색했습니다. 실제 길 찾기 자료로 사용하기에는 부정확합니다.

## 오늘도 강남

- [코드깎는노인의 골목 시연](https://youtu.be/F-zxapuRPiE)에서 나무 사이로 들어오는 역광, 손으로 만든 간판의 두께, 젖은 석재의 질감을 관찰했습니다. [CHOI의 도시 시연](https://x.com/arrakis_ai/status/2132947747968073738)에서는 보행자 눈높이에서의 간판과 행인, 작은 가게에 들어가는 동작을 참고했습니다. [강남역 일대 전광판과 도로 사진](https://www.planmedia.co.kr/jumpmilano)을 참고해 모서리 화면과 간선도로의 비율을 잡았습니다. [서울시의 익선동 골목 사진](https://mediahub.seoul.go.kr/archives/2019534)에서 한옥 상점의 처마와 거리 폭을 관찰해 가상의 반차골목을 설계했습니다. 참고 영상과 외부 거리 사진은 출시 게임에 넣지 않았습니다.
- [반포한강공원에서 본 한강과 남산](https://mediahub.seoul.go.kr/archives/2014229)에서 강 너머의 건물과 산 능선을 살펴봤습니다. [서울시가 공개한 선박 디자인](https://mediahub.seoul.go.kr/archives/2011905)에서 쌍동선의 형태를 참고했습니다. 한강 출근선은 에용의 게임을 위해 설계한 가상의 배입니다. 선박, 수상 정원, 언덕 마을과 전망대의 모형은 코드로 제작했습니다.
- [Poly Haven CC0](https://polyhaven.com/license) 자료 중 Rob Tuytel과 Rico Cilliers의 [Fern 02](https://polyhaven.com/a/fern_02), Rico Cilliers의 [Shrub 02](https://polyhaven.com/a/shrub_02), Amal Kumar의 [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant)를 게임용으로 다시 가공했습니다. 잎 표면에는 Rico Cilliers의 [Potted Plant 01](https://polyhaven.com/a/potted_plant_01), 보행로에는 Charlotte Baglioni의 [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) 재질도 썼습니다. 게임용 식물 저작 과정을 art/plant-sources.json과 tools/nursery.cjs에 기록했습니다.
- 에용커피와 정시길, 반차골목, 아침시장의 입체 글자는 Adobe의 Noto Sans KR 및 Noto Serif KR 글꼴을 이용해 그렸습니다. 글꼴 사용 조건은 SIL Open Font License 1.1입니다. Noto Serif KR © 2017–2023 Adobe. Noto Sans KR © 2014–2021 Adobe. 사용한 문구의 윤곽을 도형으로 만들었습니다.
- 기와와 붕어빵 철판, 반차골목 자판기, 운전석과 와이퍼, 고래와 물고기, 대여 자전거, 우천 시 차체의 물방울, 옥상 코스모스와 억새, 소원 분수는 V12용 게임 코드로 제작했습니다. 거리 조명은 Blender에 포함된 Embree로 정적 기하 구조의 간접광을 계산하고 게임에서 하늘빛, 그림자와 반사를 더합니다.

## 08:17의 거리와 실내

- 강남역 유리 대합실, 11번 출구, 지하 연결로, 은행나무 공원, 사옥과 옥상, 빵집, 현상소, 강변 산책로는 서로 걸어서 갈 수 있게 구성한 가상의 동네입니다. 실제 지리, 역 출구나 버스 운행 정보와 다릅니다. 역 앞 조명과 보행 공간의 구성은 [서울시의 강남역 거리 소개](https://mediahub.seoul.go.kr/archives/2013341)를 참고했습니다.
- [Thomas Ricouard의 공간 시연](https://x.com/Dimillian/status/2131676819099361417)과 [공간별 조명 해설](https://x.com/Dimillian/status/2131676822584844724)에서 햇빛, 실내의 반사, 빛과 그림자의 관계를 참고했습니다. [Shikhar의 도시 시연](https://x.com/xikhar/status/2132653719141646577)은 교통과 보행, 고도 변화를 한 거리에서 이어가는 구성의 참고 자료입니다. 다른 작품의 모델, 영상이나 코드는 동봉하지 않습니다.
- 가게와 역의 표면에는 Poly Haven의 [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01), [Marble Tiles](https://polyhaven.com/a/marble_tiles), [Brick Wall 02](https://polyhaven.com/a/brick_wall_02)의 1K 색상, OpenGL 노멀, 거칠기 맵을 사용했습니다. [CC0 안내](https://polyhaven.com/license)
- 정적 실내의 간접광은 개발 중 [Intel Embree](https://www.embree.org/)를 이용해 미리 계산했습니다. 플레이에는 프로그램 설치가 필요 없습니다. 새로운 로딩 배경은 게임 속 강남역을 렌더링한 화면입니다.
- 0817번과 0214번의 차체, 출입문, 창호, 난간과 좌석은 이 게임용으로 만들었습니다. 가까운 버스의 승객은 보행자와 같은 인물 자료를 좌석에 맞게 변형했습니다. 손바닥과 손가락을 우산 손잡이에 맞춘 두 체형의 손 모델도 포함했습니다. 도시 외곽은 비행할 때 보이는 배경입니다.
- 08:17의 기존 대화 49개와 V12에서 더한 27개를 합친 76개 음성은 로컬 [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)로 합성했습니다. 게임 음악과 공간 효과음은 Web Audio로 구현했습니다. 출근 기록과 등장인물은 창작이며 실제 근태 자료를 사용하지 않습니다.

## 게임 안에 포함된 자료

- Three.js r180과 같은 배포본의 HDRLoader 및 RoundedBoxGeometry를 사용했습니다. MIT 고지 전문은 THREE-LICENSE.txt와 게임 실행 파일에 들어 있습니다.
- 기존 프로젝트에서 추린 HUD.woff2 글꼴을 사용했습니다. SIL Open Font License 1.1 전문은 OFL.txt와 게임 실행 파일에 있습니다. 에용랩 입구 두 문구의 윤곽과 입체 상호 14종은 같은 OFL로 배포된 Noto Sans KR에서 게임용 윤곽을 추출했습니다. 나머지 한글 간판과 일부 UI는 브라우저의 시스템 글꼴로 그립니다.
- Poly Haven의 [Asphalt Floor](https://polyhaven.com/a/asphalt_floor)와 [Concrete Floor](https://polyhaven.com/a/concrete_floor)에서 1K 색상과 OpenGL 노멀 맵을 사용했습니다. 파일은 asphalt.jpg, asphaltn.jpg, concrete.jpg, concreten.jpg입니다.
- 아침과 새벽의 하늘은 Poly Haven의 [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky) 2K와 [Kloppenheim 02 Pure Sky](https://polyhaven.com/a/kloppenheim_02_puresky) 1K를 읽어 게임 조명에 맞춰 표현했습니다. [Poly Haven의 CC0 안내](https://polyhaven.com/license)를 확인할 수 있습니다.
- 건물과 차체에는 Poly Haven의 [Modern Buildings](https://polyhaven.com/a/modern_buildings) 2K HDR 조명과 게임 속 거리의 반사를 함께 계산합니다. [Granite Wall](https://polyhaven.com/a/granite_wall), [Galvanized Sheet Metal](https://polyhaven.com/a/galvanized_sheet_metal), [Metal Plate](https://polyhaven.com/a/metal_plate)의 1K 색상, 표면 방향, 거칠기 맵은 돌과 금속에 적용했습니다. 위의 Poly Haven 자료는 CC0입니다.

## 등장인물과 동작

- [MakeHuman Community의 시스템 자료](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 중 CC0 묶음에서 의상, 머리카락, 얼굴 구성 요소, 신발과 텍스처를 사용했습니다. [hm08 메시](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), [골격과 가중치](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/rigs), [체형 데이터](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails)의 헤더에 CC0가 명시돼 있습니다. Copyright (C) 2020–2021 Data Collection AB, Joel Palmius, Jonas Hauquier.
- 의상을 입은 인물에 필요한 부위를 골격에 맞게 결합하고 관절 변형, 정점 음영, 거리별 메시, 눈 깜빡임, 시선, 발 디딤과 무릎 위치 계산을 구현했습니다. 원본 인체 프로젝트는 동봉하지 않습니다.
- 보행과 달리기는 [Carnegie Mellon University Motion Capture Database](https://mocap.cs.cmu.edu/)의 07_01, 07_02, 35_01, 09_01에서 동작을 추려 게임 골격과 보폭에 맞춘 네 가지 주기의 제어값을 사용합니다. 원본 ASF 및 AMC 파일은 포함하지 않습니다. CMU 자료 자체를 변환본을 포함해 별도 판매하지 마세요.
- The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

- 가상 직장인 여섯 명의 피부 자료는 내장 이미지 생성 도구로 만든 원본을 WebP로 압축했습니다. 눈동자와 눈꺼풀, 입술과 표정은 캐릭터의 3D 골격과 셰이더가 움직입니다.
- 사원증을 잡는 두 가지 손과 커피컵을 잡는 손은 같은 CC0 골격과 메시에서 손가락을 다시 구부려 맞췄습니다. V8에서는 근접 표면 분할, 캐릭터별 머리카락, 안경, 목걸이와 사원증을 추가했습니다. 가상 회사와 모든 대화는 게임 전용 설정입니다.

- V9의 모자, 헤드폰, 비둘기, 두 빨대, 휴지와 키오스크를 게임용으로 모델링했습니다. 손가락 포즈는 같은 CC0 손을 펼치거나 구부려 만들었습니다. 사진실과 전광판은 사용자가 선택한 게임 속 화면만 사용합니다.
- 특별편, 사진실, 대리 출근, 강남김밥, 거리 장면에 담긴 한국어 음성 75개는 가상 배역을 위한 대사입니다. [Qwen3-TTS CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)를 로컬에서 실행하고 테이크를 골라 게임에 넣었습니다. 대사 파형과 한글 모음을 바탕으로 입 모양의 타이밍을 추정합니다. 사용자의 목소리와 유튜브 내레이션은 사용하지 않았습니다. 음성 모델은 동봉하지 않습니다.
- V9 첫 화면, 광고 네 장, 비행 기념 카드와 결말 엽서의 삽화는 내장 이미지 생성 도구로 제작했습니다. 사건 연출과 네컷 사진, 전광판 속 인물은 게임의 3D 장면에서 그렸습니다.

## V10의 칼퇴 결재전과 짤 서랍

- 제목 그림과 24컷은 V9 표지 속 가상 인물을 기준으로 이 게임을 위해 새로 생성한 일러스트입니다. 장면에 맞춘 한글 대사와 효과선, 기울어진 테두리는 게임이 실행 중에 그립니다.
- “회사에 와졌어”, “어차피 오늘 울려고 했음”, 특정 한 부분에 감동하는 말투는 [고구마팜의 2026년 11월 밈 모음](https://gogumafarm.kr/%EC%9C%A0%ED%96%89-%EB%B0%88-%EC%86%8C%EA%B0%9C-%E2%86%90-%EC%9D%B4-%EB%B6%80%EB%B6%84-%EC%A7%84%EC%A7%9C-%EA%B0%90%EB%8F%99-2026%EB%85%84-11%EC%9B%94-%EC%B5%9C%EC%8B%A0-%EB%B0%88-%EB%AA%A8%EC%9D%8C/)에 나온 용례를 참고해 출근길 상황에 맞게 각색했습니다.
- [연합뉴스의 원주시 앵무새 패러디 보도](https://www.yna.co.kr/amp/view/AKR20261207105800062)에서 한쪽만 의욕적으로 다가가는 몸짓을 참고했습니다. 게임에서는 안경을 쓴 오리와 눈을 피하는 직원의 모습으로 바꿨습니다. 원본 영상, 사진, 노래는 포함하지 않았습니다.
- 책상, 오리, 회전형 도장 손잡이, 커피잔, 폴더, 흩날리는 종이, 창밖 사무실은 게임 안에서 만든 3D 장면과 절차적 재질입니다. 칼퇴 결재전의 음악과 도장, 인쇄, 종이 소리는 Web Audio를 이용해 합성했습니다.

## 거리와 시연 참고 자료

- [강남역 거리 사진](https://bestcta72.tistory.com/390)에서 미디어폴과 상가 간판, 거리 시설을 참고했습니다. 원본 사진은 포함하지 않았습니다.
- [참고한 웹게임 시연](https://m.dcinside.com/board/ai_utilize/243701?headid=30)에서 인물과 거리의 비율, 가까운 상호작용 안내, 걷기와 배달 장면을 살펴봤습니다.
- 서울시 내 손안에 서울에 실린 [강남역 가로 정비 현장](https://mediahub.seoul.go.kr/news/article/newsArticlePrintPopup.do?articleNo=2013360)과 [강남역 중앙버스정류소 현장](https://mediahub.seoul.go.kr/archives/2018715)의 사진을 보고 흰색 그늘막, 가로 화단과 횡단보도, 역 입구와 상권의 거리감을 참고했습니다. 타인의 게임과 현장 사진은 이 빌드에 포함하지 않았습니다.
- 11번과 12번 출구 사이의 통로, 모닝 급행, 에용밸리역, 등장 상호와 노선은 이 게임에서 각색하거나 만든 설정입니다.

- 일요일 072번의 손잡이와 좌석, 뒷문 배치를 정할 때 [서울 시내버스 객실 사진](https://ameblo.jp/h916-kibiexp31/entry-12813046945.html)을 참고했습니다. 에용여객, 072번과 정류장 번호, 배차 및 요금은 이 게임 속 설정입니다.

## 자체 제작 요소와 도구

- 저상버스는 Three.js로 차체, 바닥과 계단, 좌석과 난간을 따로 모델링하고 창문, 리더기, 하차벨, 전광판, 번호판, 승하차문과 교통카드를 구현했습니다. 오리지널 곡 〈환승할까요〉의 일요일 버전은 103 BPM입니다.
- 버스 안 다섯 문장에는 로컬 [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice)의 한국어 합성 음성 Sohee를 사용했습니다. 음색 및 속도 조절, 필터, 레벨과 짧은 잔향을 적용한 PCM만 포함합니다. 실제 버스 녹음이나 모델 가중치는 포함하지 않았습니다.

- 메뉴에 들어가는 네 가지 음식 사진은 내장 이미지 생성 도구로 만든 뒤 한 장의 WebP 파일로 인코딩했습니다. 상호와 메뉴 글자는 게임 코드에서 그립니다.
- 오리지널 배경 음악 〈환승할까요〉는 16마디의 전자피아노, 베이스, 기타와 드럼을 Web Audio로 합성합니다. 요일별 미션과 남은 시간에 따라 96~118 BPM으로 바뀝니다. 특별편 〈잠깐만요!〉는 배탈이 나면 126~137 BPM, 추격전에서는 149 BPM으로 연주됩니다. 대리 출근은 146 BPM으로 기타와 리드 선율을 연주합니다. 고리 통과음, 날갯짓, 컵, 노크, 발소리, 열차 가감속, 우산과 빗소리도 상황에 맞춰 합성합니다. 실제 역 안내 방송이나 상용 음반은 사용하지 않았습니다.

- 쿠페, 버스, 택시와 일반 차량, 도시 구조와 전광판, 간판, 지하통로, 상점, 소품은 기존 에용 게임의 작업물과 이번 버전의 절차적 모델링을 결합했습니다. 지명은 실제 지역에서 따왔고 장면과 미션은 창작입니다. 음악, 엔진, 빗소리, 발걸음과 문종은 Web Audio로 합성합니다.
- 선택적 원자료 변환 단계에서 NumPy와 sharp로 수치 데이터와 텍스처를 정리하고 [meshoptimizer](https://github.com/zeux/meshoptimizer)로 메시를 단순화했습니다. esbuild는 HTML 빌드, Playwright와 FFmpeg는 검증과 시연 녹화에 사용했습니다. 개발 도구의 실행 파일은 배포 묶음에 넣지 않았습니다.

- 한강 야간선은 [Shikhar의 도시 시연](https://x.com/xikhar/status/2132653719141646577)에서 입체 교차로와 지붕이 덮인 상가, 물 위를 비행하는 구성을 참고했습니다. 에용 GT 차체와 변형 기구, 주변 교통, 교량과 나선형 연결로, 타워와 상점, 수상버스는 게임 코드에서 별도 제작한 가상 공간과 차량입니다. 실제 지도가 아닙니다.
- 한강 야간선 상가 안쪽에는 내장 이미지 생성 도구로 만든 네 가지 실내 배경을 사용했습니다. 음악과 주행음은 Web Audio로 합성합니다.

위 라이선스는 각각 해당 자료에 적용됩니다. 이 문서가 에용 게임 전체의 재배포 허가를 뜻하지는 않습니다.

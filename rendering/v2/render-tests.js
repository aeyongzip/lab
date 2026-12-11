/* Six-second rerenders linked to their source catalog entries. */
window.renderingTestBatch = {
  "model": "GPT-6.2 Sol · Ultra",
  "seconds": 6,
  "specs": "1280 × 720 · 24fps · 6초 · 무음 H.264",
  "topics": {
    "style": "화풍",
    "edit": "편집·타이밍"
  },
  "items": [
    {
      "id": "style-ink",
      "kind": "catalog-test",
      "sourceId": "ink",
      "title": "기본 잉크 · 토큰에서 회로까지",
      "topics": [
        "style"
      ],
      "summary": "굵은 잉크선과 단단한 그림자로 장치의 움직임을 따라갑니다.",
      "condition": "같은 가상 장치에서 토큰을 넣고 램프를 켭니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "코발트 투입구와 민트 신호가 굵은 외곽선과 접지 그림자 위에서 분리돼 보입니다.",
      "limit": "휴대폰 크기로 줄였을 때 잔선의 대비가 약해집니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "id": "style-clean-info",
      "kind": "catalog-test",
      "sourceId": "clean-info",
      "title": "클린 인포 · 주황 선을 따라가는 회로",
      "topics": [
        "style"
      ],
      "summary": "모눈 위에 회로를 배치하고 활성 구간만 주황으로 그렸습니다.",
      "condition": "같은 가상 장치에 50px·250px 모눈과 주황 강조색 하나를 적용했습니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "흰 회로 위의 주황 진행선이 토큰 투입과 점등 사이의 경로를 짚어줍니다.",
      "limit": "정보 경로 중심 도식입니다. 소품의 재질이나 깊이는 별도의 연출이 필요합니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "id": "style-soft-flat",
      "kind": "catalog-test",
      "sourceId": "soft-flat",
      "title": "소프트 플랫 · 톡 튀는 토큰",
      "topics": [
        "style"
      ],
      "summary": "둥근 색면과 토큰의 움직임으로 장치가 켜지는 과정을 보여줍니다.",
      "condition": "같은 가상 장치에서 토큰을 넣고 램프를 켭니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "웃는 토큰이 통통 튀며 이동하고, 밝아진 램프가 마지막 변화로 남습니다.",
      "limit": "중간 밝기의 색이 맞닿는 작은 표시는 휴대폰 크기에서 대비가 약합니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "id": "style-pixel-quest",
      "kind": "catalog-test",
      "sourceId": "pixel-quest",
      "title": "픽셀 퀘스트 · 토큰 하나로 작동하는 장치",
      "topics": [
        "style"
      ],
      "summary": "계단형 픽셀과 퀘스트 화면으로 토큰을 넣는 단계를 보여줍니다.",
      "condition": "같은 가상 장치에서 토큰을 넣고 램프를 켭니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "320 × 180 픽셀 원화를 정수 4배로 키우고, 점등할 때 상태 숫자를 0/1에서 1/1로 바꿨습니다.",
      "limit": "작은 상태창 숫자는 휴대폰 크기에서 더 크게 배치할 여지가 있습니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "id": "style-vintage-engraving",
      "kind": "catalog-test",
      "sourceId": "vintage-engraving",
      "title": "빈티지 판화 · 판 위에 그려지는 점등 경로",
      "topics": [
        "style"
      ],
      "summary": "세피아와 교차 해칭 위에 붉은 표식으로 회로의 변화를 그렸습니다.",
      "condition": "같은 가상 장치에서 토큰을 넣고 램프를 켭니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "고정된 세피아 종이와 해칭 위에서 붉은 신호선과 검인이 새로 표시한 흔적처럼 보입니다.",
      "limit": "작은 해칭과 바탕체는 화면을 줄이면 옅어집니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "id": "style-clay-diorama",
      "kind": "catalog-test",
      "sourceId": "clay-diorama",
      "title": "클레이 디오라마 · 토큰과 장치의 깊이",
      "topics": [
        "style"
      ],
      "summary": "둥근 소품, 음영과 접촉 그림자로 미니어처 같은 깊이를 만들었습니다.",
      "condition": "같은 가상 장치에서 토큰을 넣고 램프를 켭니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "크림 받침과 접촉 그림자가 둥근 민트색 소품의 바닥 위치를 잡아줍니다.",
      "limit": "2D 레이어의 하이라이트와 그림자로 깊이를 만든 시험입니다. 카메라를 크게 돌리는 장면은 별도 렌더가 필요합니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "id": "style-noir-cinematic",
      "kind": "catalog-test",
      "sourceId": "noir-cinematic",
      "title": "시네마틱 누아르 · 불빛으로 드러나는 단서",
      "topics": [
        "style"
      ],
      "summary": "어두운 바탕에서 호박빛과 청록으로 필요한 단서를 드러냅니다.",
      "condition": "같은 가상 장치에서 토큰을 넣고 램프를 켭니다. 0–1.5초 장치 소개, 1.5–4초 삽입과 신호 이동, 4–6초 점등.",
      "engine": "Pillow·NumPy 2D 프레임 렌더 · FFmpeg 인코딩",
      "result": "어두운 화면에서 청록 회로 신호와 최종 호박색 점등이 순서대로 시선을 받습니다.",
      "limit": "불이 켜지기 전의 기기 윤곽은 어두운 디스플레이에서 약합니다.",
      "script": "scripts/style-test-batch.py"
    },
    {
      "kind": "research-test",
      "id": "test-shadcn-ui",
      "mediaStem": "research-motion-shadcn-ui",
      "sourceId": "shadcn-ui",
      "title": "큰 단어 뒤에 짧은 설명 붙이기",
      "topics": [
        "edit",
        "software"
      ],
      "summary": "가상 제품 화면에서 큰 강조어와 설명문을 순서대로 보여줍니다.",
      "script": "scripts/research-motion-render.py",
      "condition": "가상 기능 이름 ‘압축’을 먼저 띄우고 같은 화면에서 설명문으로 전환했습니다.",
      "engine": "Pillow 타이포그래피 프레임 · FFmpeg 인코딩",
      "result": "0.33초에 큰 강조어가 완성되고, 2.25초에 설명문으로 전환해 끝까지 유지했습니다.",
      "limit": "짧은 이름과 한 문장으로 시험했습니다. 긴 문구에는 읽을 시간을 따로 잡아야 합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-kishimisu-shader",
      "mediaStem": "research-motion-kishimisu-shader",
      "sourceId": "kishimisu-shader",
      "title": "셰이더 수식의 효과를 한 겹씩 켜기",
      "topics": [
        "software",
        "camera"
      ],
      "summary": "가상 셰이더 패턴을 단계별로 쌓으며 화면이 달라지는 지점을 살펴봅니다.",
      "script": "scripts/research-motion-render.py",
      "condition": "완성 패턴을 먼저 보여준 뒤 고리, 각도 왜곡, 색과 빛을 차례로 얹었습니다.",
      "engine": "NumPy 픽셀 수식 · Pillow 합성 · FFmpeg 인코딩",
      "result": "0.96초에 원형 파동, 2.33초에 각도 왜곡, 3.625초에 색과 빛을 보여줬습니다.",
      "limit": "CPU에서 픽셀 수식을 실행해 보이는 변화를 확인했습니다. GLSL로 옮길 때는 브라우저에서 별도 확인이 필요합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-dan-3d-open",
      "mediaStem": "research-motion-dan-3d-open",
      "sourceId": "dan-3d-open",
      "title": "3D 물체에서 선택 화면으로 이어가기",
      "topics": [
        "camera",
        "software"
      ],
      "summary": "가상 오브젝트의 입체 화면에서 선택 화면으로 넘어간 뒤 다른 각도로 돌아옵니다.",
      "script": "scripts/research-motion-render.py",
      "condition": "가상 로봇 입체 모형을 렌더하고, 설정 UI에서 부품을 고른 뒤 위쪽 카메라로 돌아왔습니다.",
      "engine": "NumPy 3D 메시·원근 투영 · Pillow 합성 · FFmpeg 인코딩",
      "result": "1.75초에 설정 화면, 2.625초에 선택 표시, 4.125초부터 위쪽 시점으로 이어졌습니다.",
      "limit": "가상 UI에 선택 장면을 그린 편집 테스트입니다. 제품의 실제 조작 반응은 별도 데모가 필요합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-snail-skill-comparison",
      "mediaStem": "research-motion-snail-skill-comparison",
      "sourceId": "snail-skill-comparison",
      "title": "비교판에서 고른 예제만 움직이기",
      "topics": [
        "edit",
        "software"
      ],
      "summary": "여러 가상 시안 중 하나를 고른 뒤 크게 열어 움직임을 보여줍니다.",
      "script": "scripts/research-motion-render.py",
      "condition": "동일한 막대 값 일곱 개로 동시·왼쪽 우선·가운데 우선 공개 방식을 배열했습니다.",
      "engine": "Pillow 비교판·그래프 프레임 · FFmpeg 인코딩",
      "result": "왼쪽 우선 방식을 골라 크게 열고, 3초부터 각 막대를 0.23초 간격으로 움직였습니다.",
      "limit": "평가 범위는 선택한 방식 한 편을 목록에서 골라 재생하는 시퀀스입니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-motion-canvas-code",
      "mediaStem": "research-motion-motion-canvas-code",
      "sourceId": "motion-canvas-code",
      "title": "바뀐 한 줄을 실행 결과로 잇기",
      "topics": [
        "software"
      ],
      "summary": "코드 전체로 문맥을 잡고 바뀐 줄과 실행 결과를 연결합니다.",
      "script": "scripts/research-motion-render.py",
      "condition": "예제의 등속 이동을 감속 곡선으로 바꾸고 화면에 보이는 JavaScript를 Node.js 24에서 실행했습니다.",
      "engine": "Node.js 24 예제 실행 · Pillow 프레임 · FFmpeg 인코딩",
      "result": "1.625초에 바뀐 줄을 강조하고 2.875초부터 곡선과 이동점을 보여줬습니다. 시간 50%에서 거리 87.5%에 도달했습니다.",
      "limit": "자체 실행으로 코드 강조와 계산 결과가 연결되는지 확인했습니다. Motion Canvas 프로젝트에 적용하는 작업은 별도입니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-buried-river-route",
      "sourceId": "buried-river-route",
      "title": "지도에서 경유지를 지나가는 순서로 보여주기",
      "topics": [
        "map"
      ],
      "summary": "가상 유역의 길을 그리면서 지명을 이동 순서대로 표시합니다.",
      "script": "scripts/research-edit-route.py",
      "condition": "가상 유역에서 솔샘, 갈대문, 별개펄로 이어지는 한 경로에 이동선과 지명 표시를 넣었습니다.",
      "engine": "Pillow 지도·경로 프레임 · FFmpeg 인코딩",
      "result": "0.33초부터 선을 그리고, 2.08초에 갈대문에 닿아 잠깐 멈춘 뒤 4.33초에 별개펄을 공개했습니다.",
      "limit": "가상의 경로 세 지점으로 시험했습니다. 지명이 밀집한 지도에서는 라벨 간격을 따로 점검해야 합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-buried-terrain",
      "sourceId": "buried-terrain",
      "title": "가상 협곡을 카메라로 따라가기",
      "topics": [
        "map",
        "camera"
      ],
      "summary": "고도 차이가 있는 가상 지형을 카메라가 따라가며 공간의 깊이를 보여줍니다.",
      "script": "scripts/research-edit-terrain.py",
      "condition": "삼각형 메시로 만든 가상 협곡에서 카메라를 하류 방향으로 보내면서 고도를 낮췄습니다.",
      "engine": "NumPy 지형 메시·3D 원근 투영 · Pillow 프레임 · FFmpeg 인코딩",
      "result": "카메라 높이가 5.50에서 1.91 장면 단위까지 내려가며, 위에서 보던 강이 협곡 안의 경로로 이어집니다.",
      "limit": "가상의 높이 모형입니다. 실제 협곡의 지형, 거리와 고도는 지도 자료가 필요합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-narration-cue",
      "sourceId": "narration-cue",
      "title": "내레이션 큐와 차트 전환 맞추기",
      "topics": [
        "data",
        "edit"
      ],
      "summary": "화면에 표시한 가상 발화 큐와 차트의 변화를 같은 시점에 배치했습니다.",
      "script": "scripts/research-edit-narration.py",
      "condition": "화면에 월요일 12분과 금요일 7분을 읽는 가상의 문장 두 개를 붙이고 차트 변화를 맞췄습니다.",
      "engine": "Pillow 문장 큐·차트 프레임 · FFmpeg 인코딩",
      "result": "1초와 3.25초에 문장 큐를 바꾸고, 4초에 마지막 값과 선을 완성해 남겼습니다.",
      "limit": "음성 대신 화면 문장으로 확인한 무음 실험입니다. 실제 발화에 적용할 때는 발화 시작점을 다시 맞춰야 합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-chapter-render",
      "sourceId": "chapter-render",
      "title": "바뀐 가운데 챕터만 다시 렌더하기",
      "topics": [
        "edit"
      ],
      "summary": "세 구간 중 가운데만 바꾸고, 렌더한 구간을 연결했습니다.",
      "script": "scripts/research-edit-chapters.py",
      "condition": "2초짜리 세 구간을 렌더하고 가운데 구간의 수치만 3건에서 4건으로 바꾼 다음 다시 연결했습니다.",
      "engine": "Pillow 구간 렌더 · FFmpeg concat 스트림 복사",
      "result": "가운데 48프레임 전체가 바뀌었고, 앞뒤 96프레임은 디코딩한 프레임 해시가 일치했습니다.",
      "limit": "동일한 해상도, 코덱, 프레임레이트로 맞춘 무음 클립 세 구간에서 확인했습니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    },
    {
      "kind": "research-test",
      "id": "test-ffmpeg-zoompan",
      "sourceId": "ffmpeg-zoompan",
      "title": "원문 맥락을 보여준 뒤 핵심으로 확대하기",
      "topics": [
        "evidence",
        "camera"
      ],
      "summary": "가상 자료 전체에서 확인할 부분까지 화면이 이동합니다.",
      "script": "scripts/research-edit-zoompan.py",
      "condition": "가상 열람실의 센서 기록에서 2번 센서의 18 lx가 적힌 부분으로 이동했습니다.",
      "engine": "Pillow 원본 캡처 · FFmpeg zoompan",
      "result": "0–1초에 원문 전체를 두고, 1–3.5초에 2.15배까지 확대했습니다. 마지막 2.5초는 문장을 읽을 수 있게 고정했습니다.",
      "limit": "고해상도 가상 문서 한 장을 사용했습니다. 실제 흐린 캡처는 최종 배율과 글자 가독성을 다시 확인해야 합니다.",
      "extraScripts": [
        "scripts/render_support.py"
      ]
    }
  ]
};

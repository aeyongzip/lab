window.renderingCodexBatch = {
  "model": "GPT-6.3 Astra · Max",
  "specs": "1920 × 1080 · 30fps · 5초 · 무음 H.264",
  "condition": "닷은 GPT-6.2 Astra Max, 코덱스는 GPT-6.3 Astra Max로 각 장면의 코드를 작성했습니다. 닷과 코덱스 영상은 모두 1080p·30fps·5초입니다. 구현과 연출도 달라 추천은 장면의 쓰임새를 기준으로 했습니다.",
  "overview": {
    "id": "codex-comparison",
    "kind": "codex",
    "title": "닷과 코덱스 · 25편 나란히 보기",
    "seconds": 125,
    "summary": "왼쪽은 닷의 GPT-6.2 Astra Max, 오른쪽은 코덱스의 GPT-6.3 Astra Max입니다. 화풍 7편, 연구 기법 10편, 이전 실험 5편, 팝업 3편을 차례로 재생합니다.",
    "condition": "같은 주제로 따로 작성한 코드를 실행해 만든 두 영상을 원래 속도로 맞췄습니다. 코드와 연출, 렌더 도구가 달라 결과에는 모델과 제작 방식의 차이가 함께 반영됩니다.",
    "specs": "1920 × 1080 · 30fps · 2분 5초 · 무음 H.264",
    "video": "media/codex63/comparison.mp4",
    "poster": "media/codex63/comparison.webp"
  },
  "items": {
    "style-ink": {
      "summary": "번개 무늬 토큰이 투입구로 튀어 오르고, 계기판을 지난 민트색 신호가 큰 전구까지 이어집니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_draw.py"
      ],
      "dotNote": "종이 위에 얇은 펜으로 그린 듯한 장치와 단계 표시가 차분합니다. 가는 회로선은 작게 보면 희미해집니다.",
      "codexNote": "검은 윤곽과 굵은 신호선 덕에 전구까지 눈으로 따라가기 쉽습니다. 점등할 때 반짝임이 크게 튑니다.",
      "preferred": "코덱스",
      "reason": "설명 첫 장면에서 토큰의 움직임과 불이 켜진 순간을 힘 있게 보여줍니다."
    },
    "style-clean-info": {
      "summary": "주황색 신호가 진행하는 지점과 투입·전달·점등 세 단계의 진행률을 함께 표시했습니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_draw.py"
      ],
      "dotNote": "넓은 여백을 두고 한 가닥 선으로 장치를 잇습니다. 작은 모눈과 눈금은 축소하면 사라집니다.",
      "codexNote": "계기판의 파형과 굽은 전선에 주황색이 차례로 들어옵니다. 맨 아래 진행률까지 보면 정보량이 많습니다.",
      "preferred": "닷",
      "reason": "다른 자막을 얹는 설명 영상에서는 여백이 넉넉해 신호선을 가리지 않고 쓰기 좋습니다."
    },
    "style-soft-flat": {
      "summary": "둥근 토큰이 항구의 작은 장치로 뛰어들면 바닥에 놓인 전선을 따라 신호가 흐르고 등대가 빛을 비춥니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_draw.py"
      ],
      "dotNote": "보라색 장치와 꽃, 아래쪽 단계 표시가 읽을 순서를 알려줍니다. 연한 배경 위로 신호선도 옅게 보입니다.",
      "codexNote": "토큰과 등대를 크게 놓고 마지막에 노란 빛줄기로 점등을 보여줍니다. 갈매기와 배도 함께 움직입니다.",
      "preferred": "코덱스",
      "reason": "말을 덜어낸 도입부에서 등대에 불이 켜지는 결과만으로 이야기를 마칠 수 있습니다."
    },
    "style-pixel-quest": {
      "summary": "해 질 녘 도시를 배경으로 토큰이 장치에 들어가면 상태창이 0/1에서 1/1로 바뀌고 전구에 불이 들어옵니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_draw.py"
      ],
      "dotNote": "다리와 산, 달까지 넓게 잡아 탐험하는 느낌이 납니다. 장치에 비해 배경이 큽니다.",
      "codexNote": "전구와 계기판을 키워 신호가 흐르는 방향을 짚기 쉽습니다. 하트와 도시의 불빛도 계속 눈에 띕니다.",
      "preferred": "코덱스",
      "reason": "게임 화면을 빌려 성공 조건을 설명할 때 숫자와 점등이 함께 읽힙니다."
    },
    "style-vintage-engraving": {
      "summary": "낡은 기계 도해처럼 투입구와 톱니를 그렸습니다. 붉은 선이 접점을 지나 전구에 닿으면 필라멘트 주변으로 빛이 퍼집니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_draw.py"
      ],
      "dotNote": "옆에서 본 장치의 두께와 촘촘한 해칭이 오래된 인쇄물처럼 보입니다. 내부 구조는 눈금판 뒤에 가려집니다.",
      "codexNote": "정면에서 톱니와 접점이 움직이는 순서를 볼 수 있습니다. 도해 아래의 작은 영문은 한눈에 읽기 어렵습니다.",
      "preferred": "코덱스",
      "reason": "기술사 영상에서 부품 사이로 신호가 이동하는 과정을 설명하기 좋습니다."
    },
    "style-clay-diorama": {
      "summary": "꽃 모양 램프와 투입구를 입체로 만들고, 토큰이 들어가면 푸른 전선에 불이 들어오게 했습니다.",
      "engine": "OpenGL · GLSL 3D 광선 행진 · GPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_gpu.py",
        "scripts/codex63/styles_gpu.frag"
      ],
      "dotNote": "눈금판과 작업대가 한 프레임에 들어와 기계의 쓰임새를 짐작하기 쉽습니다. 하단 단계 표시는 작습니다.",
      "codexNote": "카메라가 옆으로 돌면서 바닥의 전선을 따라 불빛이 번집니다. 웃는 얼굴 쪽으로도 시선이 갑니다.",
      "preferred": "코덱스",
      "reason": "어린 시청자에게 점등 원리를 소개할 때 꽃이 환해지는 순간이 또렷합니다."
    },
    "style-noir-cinematic": {
      "summary": "비스듬한 그림자 아래에 계기판과 유리 전구를 놓고, 전선을 타고 온 청록색 신호가 필라멘트를 밝히게 했습니다.",
      "engine": "OpenGL · GLSL 3D 광선 행진 · GPU",
      "script": "scripts/codex63/styles.py",
      "extraScripts": [
        "scripts/codex63/styles_gpu.py",
        "scripts/codex63/styles_gpu.frag"
      ],
      "dotNote": "어두운 작업대 위로 금속 모서리와 필라멘트만 도드라집니다. 작은 화면에서는 전선이 어둠에 묻힙니다.",
      "codexNote": "장치를 돌려 보면서 계기판 바늘과 밝은 전선을 따라갈 수 있습니다. 전구가 켜지면 유리 가장자리까지 빛이 퍼집니다.",
      "preferred": "닷",
      "reason": "단서를 조금씩 드러내며 긴장감을 쌓는 장면에서는 암부가 깊고 빛이 좁게 모이는 쪽이 어울립니다."
    },
    "test-shadcn-ui": {
      "summary": "‘압축’ 두 글자를 줄여 설명을 넣을 자리를 만들고, 오른쪽 문서 아홉 줄을 세 줄로 모았습니다.",
      "engine": "Pillow · CPU",
      "script": "scripts/codex63/research.py",
      "dotNote": "‘축’ 한 글자와 문서의 세 줄에 같은 주황색을 써서 기능 이름과 결과를 연결합니다.",
      "codexNote": "오른쪽 문서에 9줄에서 3줄로 줄어든 결과가 남습니다. 왼쪽 설명과 양쪽을 번갈아 읽게 됩니다.",
      "preferred": "닷",
      "reason": "제품 기능을 처음 소개하는 한 문장에 맞춰 강조어에서 설명으로 시선을 옮기기 쉽습니다."
    },
    "test-kishimisu-shader": {
      "summary": "완성한 파동을 짧게 보여준 뒤 동심원, 각도 왜곡, 발광 순서로 셰이더를 다시 쌓았습니다.",
      "engine": "ModernGL · GLSL · GPU, Pillow 합성",
      "script": "scripts/codex63/research_gl.py",
      "extraScripts": [
        "scripts/codex63/research.py"
      ],
      "dotNote": "옆 패널에서 현재 단계를 테두리로 짚어줍니다. 패턴을 둘러싼 작은 문구가 많습니다.",
      "codexNote": "화면을 채운 파동과 세 줄의 수식을 바로 대조할 수 있습니다. 밝은 색이 켜지면 가는 글씨보다 패턴이 먼저 보입니다.",
      "preferred": "코덱스",
      "reason": "빛이 들어오기 전과 후의 차이가 선명해 수식 하나가 만든 변화를 멈춰서 설명하기 좋습니다."
    },
    "test-dan-3d-open": {
      "summary": "운반 로봇의 표식 위치를 ‘상단 중앙’으로 고른 뒤 카메라를 위로 올려 부착한 자리를 보여줍니다.",
      "engine": "ModernGL · GLSL · GPU, Pillow 합성",
      "script": "scripts/codex63/research_gl.py",
      "extraScripts": [
        "scripts/codex63/research.py"
      ],
      "dotNote": "조작 화면이 작아도 차체가 처음부터 끝까지 잘 보입니다. 표식의 모양은 확대해 봐야 분명해집니다.",
      "codexNote": "선택한 항목과 새로 붙은 표식이 같은 주황색입니다. 마지막에는 로봇보다 표식이 더 크게 다가옵니다.",
      "preferred": "코덱스",
      "reason": "선택한 옵션이 제품의 어느 부분을 바꾸는지 한 번에 짚어주기 좋습니다."
    },
    "test-snail-skill-comparison": {
      "summary": "세 시안 중 왼쪽부터 공개하는 방식을 골라 일곱 막대를 7프레임 간격으로 채웠습니다.",
      "engine": "Pillow · CPU",
      "script": "scripts/codex63/research.py",
      "dotNote": "선택한 시안을 크게 열고 빈 곳에서 막대를 올립니다. 뒤에 나타날 막대의 높이는 끝까지 봐야 압니다.",
      "codexNote": "막대마다 순서가 적혀 있고 연한 윤곽을 색으로 채웁니다. 움직이기 전에 최종 높이가 드러납니다.",
      "preferred": "코덱스",
      "reason": "세 방식의 차이를 설명할 때 숫자로 순서를 짚고 밝아지는 박자를 따라갈 수 있습니다."
    },
    "test-motion-canvas-code": {
      "summary": "등속과 감속의 이동 거리를 두 줄로 나란히 놓고, 진행률 함수를 바꾸면 두 점이 얼마나 벌어지는지 그렸습니다.",
      "engine": "Node.js 24 계산 · Pillow · CPU",
      "script": "scripts/codex63/research.py",
      "dotNote": "수정한 코드와 곡선이 같은 초록색으로 이어집니다. 중간 거리 값은 화면 아래에 작게 표시됩니다.",
      "codexNote": "두 점과 곡선이 동시에 움직여 처음에는 볼 곳이 많습니다. 중간 지점에 87.5%와 350px이 크게 남습니다.",
      "preferred": "코덱스",
      "reason": "같은 시간에 얼마나 더 멀리 갔는지 설명할 때 두 점 사이의 거리를 바로 짚을 수 있습니다.",
      "result": "Node.js 24로 400px 이동을 계산했습니다. 시간의 절반이 지났을 때 등속은 200px, 감속은 350px입니다."
    },
    "test-buried-river-route": {
      "summary": "가상의 강을 따라 솔샘, 갈대문, 별개펄을 차례로 표시하고 갈대문에서 잠시 멈췄습니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/research.py",
      "dotNote": "세밀한 지형도와 하단 기록이 답사 지도의 분위기를 살립니다. 지명은 작게 보입니다.",
      "codexNote": "굵은 강줄기 위로 경로가 이어지고 검은 바탕의 지명이 남습니다. 주변 지형 묘사는 단순합니다.",
      "preferred": "코덱스",
      "reason": "지명을 읽어가며 하류까지 따라갈 때 휴대폰에서도 경유지를 놓치기 어렵습니다."
    },
    "test-buried-terrain": {
      "summary": "협곡 위에서 강을 내려다보다 수면 가까이 내려가며 가상 지형의 상대 고도를 표시합니다.",
      "engine": "ModernGL · GLSL · GPU, Pillow 합성",
      "script": "scripts/codex63/research_gl.py",
      "extraScripts": [
        "scripts/codex63/research.py"
      ],
      "dotNote": "조감도에서 계곡 안으로 천천히 내려오며 절벽의 크기를 보여줍니다. 고도 표시는 구석에서 작게 보입니다.",
      "codexNote": "강의 물결과 절벽의 지층이 빠르게 스쳐 갑니다. 고도 변화는 크고 분명하지만 이동 속도도 빠릅니다.",
      "preferred": "닷",
      "reason": "내레이션이 긴 지형 소개에서는 굽이마다 암벽을 살펴볼 여유가 있습니다."
    },
    "test-narration-cue": {
      "summary": "가상의 문장 큐에 맞춰 월요일 12분과 금요일 7분을 표시했습니다. 두 점을 이은 뒤 줄어든 시간을 남겼습니다.",
      "engine": "Pillow · CPU",
      "script": "scripts/codex63/research.py",
      "dotNote": "왼쪽 숫자판이 문장과 함께 바뀝니다. 어느 요일의 수치인지 확인하려면 차트로 시선을 옮겨야 합니다.",
      "codexNote": "요일 위에 수치를 놓고 중앙에 ‘5분 감소’를 표시했습니다. 두 시점 사이의 선은 중간 기록처럼 보일 수 있습니다.",
      "preferred": "코덱스",
      "reason": "대기 시간이 얼마나 줄었는지 묻고 답하는 장면에서 차이까지 한눈에 읽힙니다.",
      "result": "발화 시점은 화면 아래 문장으로 표시했습니다. 음성 트랙이 없는 영상입니다."
    },
    "test-chapter-render": {
      "summary": "접수와 검수 영상은 재사용하고, 가운데 기록만 3건에서 4건으로 고쳐 다시 연결했습니다.",
      "engine": "Pillow · CPU, FFmpeg 구간 연결",
      "script": "scripts/codex63/research.py",
      "dotNote": "접수 대장과 도장이 기록물의 질감을 살립니다. 4건으로 바꾸기 전 수치는 보이지 않습니다.",
      "codexNote": "세 구간을 색으로 나누고 가운데에 ‘3건에서 4건으로 수정’을 적었습니다. 전환 때 배경색이 크게 바뀝니다.",
      "preferred": "코덱스",
      "reason": "어디를 고치고 어디를 재사용했는지 화면의 문구와 색으로 짚기 쉽습니다.",
      "result": "교체 전후의 디코딩 프레임을 대조했습니다. 가운데 54프레임이 바뀌었고 앞뒤 96프레임은 일치했습니다."
    },
    "test-ffmpeg-zoompan": {
      "summary": "열람실 배치도에서 2번 센서를 표시한 뒤 FFmpeg로 측정값이 있는 칸을 2.15배 확대했습니다.",
      "engine": "Pillow·FFmpeg zoompan · CPU",
      "script": "scripts/codex63/research.py",
      "dotNote": "눈금과 바늘이 실제 점검표 같은 인상을 줍니다. 수치가 나타난 뒤에도 계기가 시선을 끕니다.",
      "codexNote": "2번 센서와 18 lx를 같은 색으로 표시했습니다. 확대를 마치면 원래 배치도는 화면에서 사라집니다.",
      "preferred": "코덱스",
      "reason": "설명 중 조도 값을 인용할 때 센서 번호와 단위가 큰 글씨로 함께 남습니다."
    },
    "route-reveal": {
      "summary": "해안 산책로를 두 칸에 그렸습니다. 오른쪽 경로는 등대에서 시작해 시장에서 한 번 멈추고 전망대까지 이어집니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies.py",
      "dotNote": "등고선과 촘촘한 지명으로 지도책의 느낌을 살렸습니다. 두 지도를 작게 보면 이동선이 가늘어집니다.",
      "codexNote": "굵은 주홍색 선과 짙은 지명판으로 두 경로를 구별합니다. 표지판 아래 작은 길은 일부 가려집니다.",
      "preferred": "코덱스",
      "reason": "길을 미리 보여줄 때와 걷는 순서로 보여줄 때의 차이가 작은 화면에서도 잘 보입니다."
    },
    "code-focus": {
      "summary": "같은 입력에 소문자 변환을 더하고, 코드와 결과를 한 번에 보여줄 때와 차례로 보여줄 때를 비교했습니다.",
      "engine": "Node.js 24 실행 · Pillow · CPU",
      "script": "scripts/codex63/studies.py",
      "dotNote": "변수 선언과 실행 과정까지 보여줘 코드 전체를 검토하기 좋습니다. 반쪽 화면에서 글자가 작습니다.",
      "codexNote": "바뀐 식에서 결과로 선을 연결하고 ‘SEO → seo’를 크게 보여줍니다. 변수 선언 일부는 생략했습니다.",
      "preferred": "코덱스",
      "reason": "대소문자 한 줄의 효과를 짧게 설명할 때 출력 차이가 먼저 읽힙니다."
    },
    "evidence-crop": {
      "summary": "가상 편집 기록에서 오프닝에 관한 한 문장으로 다가갑니다. 노란 밑줄 위에 수정할 문장이 남습니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies.py",
      "dotNote": "왼쪽 필름과 오른쪽 편집 메모를 모두 읽을 시간이 있습니다. 확대 후에도 주변 문구가 남습니다.",
      "codexNote": "‘완성 화면을 앞에 둔다’가 화면을 채웁니다. 원래 메모에서 어디에 적힌 문장인지는 앞부분에만 보입니다.",
      "preferred": "닷",
      "reason": "왜 오프닝을 바꿨는지 앞뒤 편집 맥락을 함께 설명하는 본문에 어울립니다."
    },
    "chart-reveal": {
      "summary": "여섯 회차를 같은 눈금 위에 펼치고, 하락한 구간과 마지막 값 68에 다른 색을 썼습니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies.py",
      "dotNote": "왼쪽에 현재 수치와 직전 회차와의 차이가 함께 뜹니다. 그래프는 그만큼 작아집니다.",
      "codexNote": "점마다 값이 남고 마지막 68에 색을 채웁니다. 직전 값에서 얼마나 늘었는지는 직접 계산해야 합니다.",
      "preferred": "닷",
      "reason": "회차별로 몇 점 올랐고 내렸는지 읽어줄 때 증감 폭까지 보입니다."
    },
    "parallax": {
      "summary": "해 질 녘 산불 감시탑을 중심으로 능선과 앞쪽 나무의 이동 거리를 달리했습니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies.py",
      "dotNote": "설산과 호수의 반사가 차분한 풍경을 만듭니다. 위아래의 제목과 수치가 풍경 위에 남습니다.",
      "codexNote": "감시탑과 가까운 전나무가 멀리 있는 산보다 빨리 지나갑니다. 층별 이동량을 설명하는 표시는 없습니다.",
      "preferred": "코덱스",
      "reason": "내레이션 사이에 잠깐 풍경을 넣을 때 글자가 없어 시선을 쉬어가기 좋습니다."
    },
    "stickman-pop-in": {
      "summary": "입항 중단 소식에 놀란 선원을 가까이 잡고, 방향을 가리키는 팻말과 등대로 다음 목적지를 보여줍니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies_popup.py",
      "extraScripts": [
        "scripts/codex63/studies.py"
      ],
      "dotNote": "선원이 조타륜을 돌리기 전후로 배의 방향이 달라집니다. 멀리 있는 항구 이름은 작습니다.",
      "codexNote": "큰 표정과 말풍선 덕에 상황을 빨리 파악할 수 있습니다. 조타륜에서 배 전체로 시점이 빠르게 바뀝니다.",
      "preferred": "닷",
      "reason": "선원이 공고를 보고 항로를 바꾸기까지의 행동을 한 장면으로 보여주기에 자연스럽습니다."
    },
    "map-document-pop-in": {
      "summary": "옛 해도처럼 그린 두 항구 사이에 공고가 뜨고, 범선이 점선 항로를 벗어나 솔곶항 쪽으로 움직입니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies_popup.py",
      "extraScripts": [
        "scripts/codex63/studies.py"
      ],
      "dotNote": "항해 기록과 해저 등고선이 사료를 펼쳐 보는 분위기를 만듭니다. 지명과 도장 글씨는 작습니다.",
      "codexNote": "예정 항로는 점선, 우회 항로는 실선으로 남습니다. 공고는 ‘입항 중단’만 크게 요약했습니다.",
      "preferred": "코덱스",
      "reason": "우회 이유와 목적지를 설명할 때 공고와 두 항구를 한 화면에서 가리킬 수 있습니다."
    },
    "paper-popup-book": {
      "summary": "책 왼쪽에 물결항 입항 중단 공고가 뜨고, 배가 책등을 건너면 오른쪽 솔곶항의 건물과 등대가 일어섭니다.",
      "engine": "Pillow·NumPy · CPU",
      "script": "scripts/codex63/studies_popup.py",
      "extraScripts": [
        "scripts/codex63/studies.py"
      ],
      "dotNote": "책장을 따라 카메라가 다가가며 새 항구의 입체감이 살아납니다. 끝에는 출발지가 프레임 밖으로 밀려납니다.",
      "codexNote": "공고와 목적지를 양쪽에 남겨 우회한 이유가 계속 보입니다. 시점 변화는 적습니다.",
      "preferred": "닷",
      "reason": "장소가 바뀌는 챕터의 첫 장면에서는 책 속 항구로 들어가는 카메라 움직임이 잘 어울립니다."
    }
  }
};

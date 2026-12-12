"use strict";

// The linked works are technique references. These scenes are drawn by the local renderers.
window.longformStyles = [
  {
    id: "archive-montage", kind: "documentary", title: "기록물 콜라주",
    topics: ["opening", "narrative"], keywords: "역사 다큐멘터리 자료 사진 아카이브 철도 필름 콜라주 collage Animwood",
    summary: "찢은 종이와 흑백 기차 그림을 겹치고, 붉은 펜으로 이야기의 단서를 짚습니다.",
    placement: "잊힌 사건을 꺼내는 첫 장면. 기차가 언제, 어디에서 출발했는지 차례로 들려줄 때 어울립니다.",
    cut: "처음엔 그림만 보여 주세요. 내레이션이 단서를 말하는 순간에 붉은 표시가 들어가면 시선이 모입니다.",
    caution: "기차 그림과 승차권은 이 시안을 위해 만든 가상 자료입니다. 다큐에 쓸 때는 재구성 장면임을 밝혀 주세요.",
    sourceNote: "Animwood는 다큐멘터리 DODA에서 찢은 종이와 손글씨를 겹쳐 당시의 분위기를 살렸습니다.",
    links: [["https://animwood.com/projects/animated-documentaries/doda-animated-documentary", "Animwood · DODA 제작기"]],
    sample: ["마지막 열차", "오래된 승차권 한 장이 남았다"],
    accent: "#cb3924", ink: "#211c17", serif: false,
    direction: "흑백 인쇄물에 거친 망점과 찢긴 가장자리를 살려 줘. 사진과 기록물을 한 장씩 들이고, 마지막에 단서 하나만 붉은 색연필로 표시해 줘. 재구성한 자료는 실제 사료와 구분해 줘."
  },
  {
    id: "sea-chart", kind: "documentary", title: "손그림 항해도",
    topics: ["narrative", "transition"], keywords: "역사 탐험 지리 지도 다큐멘터리 항구 항해 무역 경로 map cartography CUMI",
    summary: "배 한 척이 세 항구를 차례로 들릅니다. 지나온 길은 바다 위에 붉은 선으로 남습니다.",
    placement: "무역로를 좇는 역사물이나 여행기에서 장소가 바뀔 때. 다음 항구를 보여 준 뒤 현장 영상으로 이어 보세요.",
    cut: "출발지는 먼저 짚고 목적지 이름은 배가 가까워졌을 때 읽어 주세요. 지도 위에서 두 지점을 한 번에 찾기 쉽습니다.",
    caution: "섬과 항구, 항로는 모두 가상입니다. 실제 사건을 설명할 때는 해당 시기의 지도와 경로를 따로 확인해 주세요.",
    sourceNote: "CUMI가 다큐멘터리에서 지도 위에 이동 경로를 그려 시청자에게 위치를 알려 주는 방식을 참고했습니다.",
    links: [["https://cumi.co.uk/map-illustration/", "CUMI · 다큐멘터리 지도 제작 사례"]],
    sample: ["섬을 잇는 길", "작은 항구에서 시작된 항해"],
    accent: "#bf4227", ink: "#182e30", serif: true,
    direction: "따뜻한 종이 질감과 청록색 바다를 바탕으로 해안선과 등고선을 펜으로 그려 줘. 배가 지나간 뒤에 항로가 남게 하고, 목적지는 도착 직전에 강조해 줘. 실제 지명을 쓸 때는 제공한 지도와 대조해 줘."
  },
  {
    id: "watercolor-bay", kind: "story", title: "수채화 기행",
    topics: ["opening", "transition", "ending"], keywords: "여행 에세이 감성 회상 해안 마을 항구 풍경 watercolor 수채화 NFB",
    summary: "옅게 번진 물감 위로 돛단배가 지나갑니다. 멀리 보이는 마을과 물에 비친 빛을 천천히 따라가 보세요.",
    placement: "여행 에세이의 첫 풍경이나 인터뷰 뒤에 이어지는 회상 장면. 말 사이에 잠깐 여백을 두고 싶을 때 좋습니다.",
    cut: "문장이 끝난 뒤에도 물결을 잠시 남겨 보세요. 다음 장면의 소리가 먼저 들어오면 전환이 부드러워집니다.",
    caution: "밝은 하늘에 긴 자막을 올리면 글자가 흐려집니다. 짧은 제목에 짙은 글자색을 권합니다.",
    sourceNote: "캐나다 국립영화위원회(NFB)의 단편 Holidays는 한 가족의 일과 휴식을 수채화 장면으로 엮었습니다.",
    links: [["https://www.nfb.ca/film/canada_vignettes_holidays/", "NFB · Holidays 감상"]],
    sample: ["포구의 아침", "바다를 깨우는 작은 돛단배"],
    accent: "#d65738", ink: "#193342", serif: true,
    direction: "종이의 흰 부분을 남기고 하늘과 바다에 물감이 번진 듯한 겹을 쌓아 줘. 먼 마을은 흐리게 두고, 가까운 배와 수면의 반사광에만 느린 움직임을 줘."
  },
  {
    id: "shadow-theatre", kind: "story", title: "종이 그림자극",
    topics: ["opening", "narrative", "ending"], keywords: "설화 역사 전설 민담 실루엣 페이퍼 컷아웃 동화 영화 야경 silhouette cutout BFI",
    summary: "달이 뜬 강 위로 등불을 단 나룻배가 지나갑니다. 검은 실루엣만으로 노를 젓는 동작이 읽힙니다.",
    placement: "전설 속 인물이 처음 등장하거나 누군가의 기억을 따라가는 대목. 인물의 정체를 한동안 감춰 두기에도 좋습니다.",
    cut: "배경음이 바뀌는 지점에서 앞쪽 실루엣이 화면을 스치게 해 보세요. 다음 장면이 자연스럽게 열립니다.",
    caution: "표정이 중요한 대화는 목소리나 별도의 인물 컷으로 보완하세요. 어두운 부분끼리 겹치면 동작을 놓치기 쉽습니다.",
    sourceNote: "영국영화협회(BFI)에 실린 로테 라이니거의 글에서 반투명 종이를 겹치고 아래에서 빛을 비추는 방법을 참고했습니다.",
    links: [["https://www.bfi.org.uk/sight-and-sound/features/scissors-make-films-lotte-reiniger-creating-her-magical-animations", "BFI · 그림자 애니메이션 제작기"]],
    sample: ["달이 뜬 뒤에", "나룻배에 등불이 켜졌다"],
    accent: "#ff9a32", ink: "#fff5d8", serif: true,
    direction: "뒤에서 빛을 비춘 종이 무대처럼 검은 윤곽과 호박색 달빛을 대비해 줘. 전경과 배경에 다른 속도를 주고, 한 가지 동작이 실루엣만으로 읽히게 해 줘."
  },
  {
    id: "lens-blueprint", kind: "explainer", title: "청사진 분해도",
    topics: ["opening", "explanation"], keywords: "과학 공학 기술 원리 테크 제품 구조 카메라 렌즈 광학 설계도 3D exploded view blueprint",
    summary: "렌즈가 한 축을 따라 벌어집니다. 겹쳐 있던 부품의 순서와 간격이 한눈에 들어옵니다.",
    placement: "제품 리뷰에서 겉모습을 본 뒤 내부 구조로 넘어가는 대목. 부품 하나가 하는 일을 설명할 때 쓰기 좋습니다.",
    cut: "부품이 가장 멀리 벌어질 때 이름을 읽고, 다시 모일 때 완성된 제품 화면으로 이어 보세요.",
    caution: "원리를 소개하기 위해 단순화한 그림입니다. 실제 제품의 치수나 광학 설계를 나타내지 않습니다.",
    sourceNote: "3D Camera Explosion은 1959년식 카메라의 부품을 분리해 보여 줍니다. 여기서는 렌즈에 초점을 맞춰 청사진으로 그렸습니다.",
    links: [["https://www.reymvndo.com/project/3d-camera-explosion", "3D Camera Explosion · 카메라 분해 연출"]],
    sample: ["렌즈 속으로", "빛이 통과하는 길을 따라가다"],
    accent: "#ffb636", ink: "#f3fbff", serif: false,
    direction: "짙은 청색 바탕에 얇은 제도선과 반투명 유리로 광학 부품을 그려 줘. 중심축은 고정하고 부품을 차례로 벌린 다음 조립해 줘. 강조할 부분 하나만 따뜻한 색으로 밝혀 줘."
  },
  {
    id: "chalk-orbit", kind: "explainer", title: "분필로 그린 우주",
    topics: ["explanation", "ending"], keywords: "분필 칠판 강의 교육 과학 우주 천문 공전 행성 궤도 판서 chalkboard TED-Ed",
    summary: "거친 칠판 위에 분필로 궤도를 그립니다. 움직이는 천체와 그 자취를 함께 볼 수 있습니다.",
    placement: "과학 강의에서 한 가지 원리를 설명하거나 앞에서 배운 내용을 그림 한 장으로 정리할 때.",
    cut: "천체를 먼저 소개하고 움직인 자리에 선이 남을 때 ‘궤도’라는 말을 꺼내 보세요. 이름과 그림이 함께 기억됩니다.",
    caution: "천체의 크기와 거리, 속도는 보기 쉽게 조정했습니다. 정량 비교에는 별도의 축척이 필요합니다.",
    sourceNote: "TED-Ed 인터뷰에서 저스틴 다우드는 칠판 한 장의 그림을 조금씩 고쳐 움직임을 만들고 분필 가루로 별을 표현했다고 설명합니다.",
    links: [["https://ed.ted.com/blog/2014/10/28/our-newest-ted-ed-lesson-was-made-entirely-out-of-chalk/", "TED-Ed · 분필로 만든 과학 애니메이션"]],
    sample: ["궤도를 그리다", "밤하늘에 남은 움직임의 자취"],
    accent: "#ffcf4b", ink: "#fbf9e9", serif: false,
    direction: "짙은 녹색 칠판에 흰 분필로 궤도를 스케치해 줘. 주요 천체 하나를 따뜻한 색으로 구분하고 움직인 자취는 남겨 줘. 모식도라면 축척이 다르다는 점을 표시해 줘."
  }
].map(style => ({
  ...style,
  video: "media/longform/" + style.id + ".mp4",
  poster: "media/longform/" + style.id + ".webp",
  seconds: 6,
  specs: "1280 × 720 · 30fps · 6초 · 무음"
}));

window.longformReel = {
  id: "longform-reel", kind: "reel", title: "롱폼 화풍 여섯 편",
  video: "media/longform/reel.mp4", poster: window.longformStyles[0].poster,
  seconds: window.longformStyles.length * 6,
  summary: "한 편에 6초씩 이어 붙였습니다. 마음에 드는 장면에서 해당 화풍을 열면 내 문구로 시안을 만들 수 있습니다."
};

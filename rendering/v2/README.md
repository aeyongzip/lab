# 에용.zip 렌더링 카탈로그

`index.html`을 열면 기존 카탈로그 29종이 먼저 나옵니다. 외부 연구는 `#research`, 직접 렌더 실험은 `#experiments`에서 볼 수 있습니다. GitHub Pages의 새 경로는 `/lab/rendering/v2/`입니다.

기존 영상과 정지 화면은 `aeyongzip/lab`에 있는 에셋을 참조합니다. 단독 미리보기에서는 원본 사이트에서 불러옵니다. 외부 카드에는 제작자가 공개한 영상·포스터 또는 출처를 읽고 만든 자체 도식의 표기가 붙습니다. X와 YouTube 플레이어는 상세 화면의 버튼을 눌렀을 때 열립니다.

## 롱폼 화풍과 시안 제작

[`#longform`](./#longform)에서 6초 샘플 여섯 편을 볼 수 있습니다. [36초 모음](./#item-longform-reel)에서 원하는 구간을 고른 뒤 **이 화풍 열기**를 누르면 참고한 제작 사례와 편집 요령이 나옵니다. 새 장면은 직접 그렸습니다. 기차 자료와 항구는 허구이며 광학 부품과 천체 궤도는 설명용 모식도입니다.

각 카드의 **시안 만들기**에서 문구와 색을 바꿉니다. 제목과 부제를 모두 비우면 샘플처럼 그림을 가운데에 배치합니다. 두 카드를 비교 목록에 담으면 같은 문구로 시안을 만들고 A, B 또는 나란히 놓은 영상으로 저장할 수 있습니다. 설정과 보관함은 이 브라우저에 저장됩니다.

장면 순서, 참고 링크, 기본 문구는 `longform.js`에서 관리합니다. `history-art.js`, `coast-art.js`, `science-art.js`의 그리기 함수가 화면 구성과 애니메이션을 담당합니다. `studio-templates.js`에서 제목과 부제를 입히고 `studio-export.js`에서 브라우저의 WebCodecs로 인코딩합니다. 배포용 샘플은 `media/longform/`에 있습니다. 모음 영상은 목록 순서대로 6초씩 사용하며, 순서를 바꾸면 모음 영상도 다시 만들어야 합니다.

## 실험 미디어 다시 만들기

지도와 코드 A/B 실험은 GPT-6.2 Sol의 Ultra 설정으로 설계했습니다. 로컬 Python과 Pillow가 프레임을 만들고 FFmpeg가 H.264와 WebP를 출력합니다. 코드 예제의 비교값은 Node.js 24에서 실제로 실행합니다.

Windows에서 `libx264`와 `libwebp`를 지원하는 FFmpeg가 필요합니다. 폰트가 다른 경로에 있다면 `--font-dir`을 지정합니다.

```powershell
python -m pip install pillow
python -B scripts/route-reveal.py --ffmpeg "C:\path\to\ffmpeg.exe"
python -B scripts/code-focus.py --ffmpeg "C:\path\to\ffmpeg.exe"
python -B scripts/render-demos.py --ffmpeg "C:\path\to\ffmpeg.exe"
python -B scripts/study-posters.py
```

지도·코드 실험은 1280 × 720, 24fps, 6초의 무음 H.264입니다. 세 이전 샘플은 같은 출력 설정에서 5초 길이입니다. 실험 내용과 확인 범위는 각 카드에 기록했습니다.

## 6초 후속 실험

기존 화풍 7종과 외부 연구 10건에 대응하는 6초 실험을 추가했습니다. 화풍은 같은 가상 장치와 3개 비트를 맞췄고, 외부 연구는 가상 자료로 기법을 다시 구현했습니다. 영상과 상세 설명에서 설계 모델, 실제 렌더 도구와 확인 범위를 볼 수 있습니다. 출처 카드와 실험 카드는 서로 연결됩니다.

화풍은 `scripts/style-test-batch.py`, 외부 연구는 `scripts/research-motion-render.py`와 `scripts/research-edit-*`에서 재현할 수 있습니다. Python 환경에 Pillow와 NumPy를 준비한 뒤 각 스크립트에 `--ffmpeg` 경로를 넘기세요. 화풍 검증에는 `--ffprobe`가 필요하고 외부 연구 코드 예시는 Node.js 24를 실행합니다. 상세 화면에서 필요한 스크립트와 공통 모듈을 내려받을 수 있습니다.

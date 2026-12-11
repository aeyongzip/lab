# 에용.zip 렌더링 카탈로그

`index.html`을 열면 기존 카탈로그 29종이 먼저 나옵니다. 외부 연구는 `#research`, 직접 렌더 실험은 `#experiments`에서 볼 수 있습니다. GitHub Pages의 새 경로는 `/lab/rendering/v2/`입니다.

기존 영상과 정지 화면은 `aeyongzip/lab`에 있는 에셋을 참조합니다. 단독 미리보기에서는 원본 사이트에서 불러옵니다. 외부 카드에는 제작자가 공개한 영상·포스터 또는 출처를 읽고 만든 자체 도식의 표기가 붙습니다. X와 YouTube 플레이어는 상세 화면의 버튼을 눌렀을 때 열립니다.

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

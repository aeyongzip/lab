# 에용.zip 렌더링 실험실

`index.html`을 브라우저에서 열면 5초 렌더 테스트와 외부 참고 자료, 기존 카탈로그를 볼 수 있습니다. 새 페이지의 GitHub Pages 경로는 `/lab/rendering/v2/`입니다.

새 테스트 3편과 포스터는 `media/`에 들어 있습니다. 기존 카탈로그 29종의 이미지와 영상은 `aeyongzip/lab`에 있는 자료를 사용합니다. 단독 미리보기에서는 원본 사이트에서 해당 자료를 불러옵니다.

## 테스트 영상 다시 만들기

Python과 Pillow, `libx264`와 `libwebp`를 지원하는 FFmpeg가 필요합니다. 스크립트는 Windows의 맑은 고딕과 Consolas를 사용합니다. 폰트 경로가 다르면 `--font-dir`을 지정하세요.

```powershell
python -m pip install pillow
python scripts/render-demos.py --ffmpeg "C:\path\to\ffmpeg.exe"
```

가상 편집 메모, 그래프 데이터, 풍경은 스크립트에서 생성합니다. 영상은 모두 1280 × 720, 24fps, 5초, 무음 H.264이며 포스터는 렌더 영상에서 추출한 WebP입니다.

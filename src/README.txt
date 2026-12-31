거문고 운지법 배우기(비공개 시안, 2026-12-30)를 고칠 때 읽는 글

파일
  index.html          화면의 뼈대와 안내 글. 손 모델의 자리는 <html data-model>에 적는다
  css/app.css         색(:root)과 짜임. 휴대폰이 기본이고 뒤쪽 @media가 태블릿, 컴퓨터, 눕힌 휴대폰을 맡는다
  js/notes.js         음 31개, 손가락, 구음, 계이름의 도, 왼손·오른손 설명 글, 따라 하기 여섯 가지. 내용을 고칠 때는 여기부터 본다
  js/app.js           지판, 지금 배울 음, 누르기, 단축키, 안내
  js/drill.js         따라 하기
  js/songs.js         노래의 가락과 조. 고친 뒤에는 node tests/check.mjs
  js/score.js         노래의 계산: 곡 읽기, 어려운 곳, 재생 계획, 안내 문장
  js/beat.js          노래의 박자: 소리판의 시계에 맞춰 소리와 두 손을 움직인다. 고친 뒤에는 node tests/play.mjs
  js/song.js          노래의 화면: 듣기, 한 음씩, 어려운 곳, 따라 타기
  tests/              설치 없이 도는 검사 두 가지
  js/voice.js         소리 계산(voice-worker.js가 미리 계산해 둔다)
  js/stage.js         무대: 두 창, 카메라, 그림과 3D 바꾸기, 돌리기와 키우기
  js/scene3d.js       three.js로 손과 악기를 그린다. skin.js는 피부 재질
  js/chart.js, chart/ 전체 운지표. 승인받은 운지표의 코드를 그대로 쓴다
  data/hands.glb.txt  4단계의 앱용 GLB를 base64로 적은 것(거문고 4단계 GLB.zip의 Geomungo_Hands_web.glb와 같다)
  img/me, img/face    3D를 열 수 없을 때의 그림 68장
  vendor/             three.js r170, GLTFLoader, meshopt 풀기

고친 뒤에 할 일
  화면에 새 글자가 생겼으면 make_font.py를 돌려 글꼴을 다시 만든다
  check_*.py는 크롬으로 화면을 여는 시험이다. lib.py의 SITE를 바꿔서 쓴다
    test_flow 음·단축키·소리 높이, test_drill 따라 하기, test_layout 화면 크기 27가지, test_misc 3D와 기기 형편, frames 손의 움직임

주소 뒤에 ?3d를 붙이면 느린 기기에서도 3D를 끄지 않는다

/* Firebase 웹 앱 설정
   사이트 주소처럼 공개돼도 괜찮은 값이에요. 여행 내용은 Firestore 보안 규칙(firestore.rules)으로
   초대받은 사람만 고칠 수 있고, 공개한 여행만 누구나 볼 수 있어요. */
window.TD_FIREBASE = {
  "apiKey": "AIzaSyDDvej5QzEMyK26PHtsApBnxDc6VWOlgD4",
  "authDomain": "travel-drawer-4189e.firebaseapp.com",
  "projectId": "travel-drawer-4189e",
  "appId": "1:1058314595365:web:326c6c2e503649104d23cc",
  "messagingSenderId": "1058314595365"
};

/* 구글 지도 API 키 (선택)
   넣어두면 모든 기기와 방문자가 구글 지도를 봐요. 브라우저용 키는 원래 공개되는 값이라,
   Google Cloud 콘솔에서 '웹사이트 제한'을 https://alsrud0686-arch.github.io/* 로 꼭 걸어두세요.
   비워두면 브라우저마다 '지도 설정'에 넣은 키를 쓰고, 없으면 OpenStreetMap을 써요. */
window.TD_GMAPS_KEY = 'AIzaSyCvjGN4_7TGXwhEsckP76M_gt6KPGrXtoU';

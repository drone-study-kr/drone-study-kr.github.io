/* 납품처마다 바꾸는 값은 이 파일에만 있다 */
window.EDU_CONFIG = {
  /* QR 에 담을 주소. 비워 두면 지금 열린 주소를 쓴다. USB(file://)나 localhost 로 열 때는 휴대폰이 접속할 수 있는 주소를 여기에 적는다 */
  publicUrl: '',
  /* 아무도 만지지 않으면 처음 화면으로 돌아가는 시간(초)과 그 전에 알리는 시간(초) */
  idleSeconds: 60,
  warnSeconds: 10,
  /* 첫 화면의 언어가 저절로 바뀌는 간격(초) */
  rotateSeconds: 6,
  /* 제안 화면(모드 없이 연 화면)에만 보이는 문의 주소. 비우면 나오지 않는다 */
  contactUrl: 'https://usannote.com/contact.html'
};

// 다크 모드 전환 기능
const darkModeToggle = document.getElementById('dark-mode-toggle');

if (darkModeToggle) {
  // 페이지 로드 시 저장된 다크 모드 설정 불러오기
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = '☀️ 라이트 모드';
  }

  // 버튼 클릭 시 다크 모드 켜기/끄기
  darkModeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-mode');

    if (isDark) {
      darkModeToggle.textContent = '☀️ 라이트 모드';
      localStorage.setItem('theme', 'dark');
    } else {
      darkModeToggle.textContent = '🌙 다크 모드';
      localStorage.setItem('theme', 'light');
    }
  });
}

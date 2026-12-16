// Chế độ trang (đặt trước khi vẽ để CSS áp đúng): web (mặc định) | overlay (cửa sổ mèo trong suốt, desktop) | panel (cửa sổ cài đặt) | ext (khung mèo do extension chèn vào trang web)
(() => {
  let m = new URLSearchParams(location.search).get('mode') || 'web';
  // app Android đã bật "mèo ra ngoài màn hình": mèo chạy trong lớp phủ của hệ thống, trang app chỉ còn bảng cài đặt
  try { if (m === 'web' && localStorage.getItem('kitten2-ov') === '1') m = 'panel'; } catch (_) {}
  document.documentElement.dataset.mode = m;
  // Ngôn ngữ: chỉ bản extension có tiếng Anh (theo ngôn ngữ của Chrome), các bản khác luôn tiếng Việt
  let en = false; try { en = m === 'ext' && !/^vi/i.test(chrome.i18n.getUILanguage()); } catch (_) {}
  if (en) document.documentElement.lang = 'en';
  window.tr = (vi, enText) => (en ? enText : vi);
})();

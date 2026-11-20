// Chế độ trang (đặt trước khi vẽ để CSS áp đúng): web (mặc định) | overlay (cửa sổ mèo trong suốt, desktop) | panel (cửa sổ cài đặt) | ext (khung mèo do extension chèn vào trang web)
document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || 'web';

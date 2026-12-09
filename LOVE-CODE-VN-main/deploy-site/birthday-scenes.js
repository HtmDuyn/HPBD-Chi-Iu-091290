(function () {
  'use strict';

  var config = window.BIRTHDAY_MEDIA || {};
  var photos = (config.images || []).slice();
  var blowButton = document.getElementById('blow-candle');
  var sceneTimer;
  var memoryTimers = [];
  var memoriesRunning = false;
  var photoIndex = 0;
  var typingTimer;
  var api = window.BirthdayScenes = {
    candleBlown: false,
    letterStarted: false,
    enableCandle: enableCandle
  };

  // Photos ship with the project; no browser storage or file selection is needed.

  function enableCandle() {
    if (api.candleBlown) return;
    blowButton.hidden = false;
    document.getElementById('candle-hint').hidden = false;
  }

  blowButton.addEventListener('click', function () {
    if (api.candleBlown || blowButton.hidden) return;
    api.candleBlown = true;
    blowButton.disabled = true;
    blowButton.textContent = 'Mong điều ước của chị sẽ thành hiện thực ♡';
    document.getElementById('candle-hint').textContent = 'Một lá thư nhỏ đang chờ chị…';
    document.querySelector('.cake').setAttribute('aria-label', 'Bánh kem với ngọn nến vừa được thổi tắt');
    document.body.classList.add('candle-out');
    var transition = document.getElementById('candle-transition');
    for (var petalIndex = 0; petalIndex < 18; petalIndex++) {
      var petal = document.createElement('span');
      petal.className = 'transition-petal';
      var angle = petalIndex / 18 * Math.PI * 2;
      petal.style.setProperty('--dx', Math.cos(angle) * (150 + Math.random() * 170) + 'px');
      petal.style.setProperty('--dy', Math.sin(angle) * (100 + Math.random() * 180) + 'px');
      petal.style.setProperty('--spin', (Math.random() * 360) + 'deg');
      petal.style.setProperty('--delay', Math.random() * .3 + 's');
      transition.appendChild(petal);
    }
    setTimeout(function () { transition.replaceChildren(); }, 5600);
    document.getElementById('wishes').replaceChildren();

    sceneTimer = setTimeout(showLetter, 3000);
  });

  var letterLines = [
    'Chúc mừng sinh nhật chị yêu! ♡',
    'Em chúc chị tuổi mới thật nhiều sức khỏe, bình an và có thêm nhiều lý do để mỉm cười.',
    'Mong những điều chị đang ấp ủ sẽ dần thành hiện thực, theo cách khiến chị thấy vui và tự hào.',
    'Cảm ơn chị vì đã luôn quan tâm và thương em theo cách riêng của chị.',
    'Bận đến mấy chị cũng nhớ dành chút thời gian làm điều mình thích và nghỉ ngơi nha.',
    'Chúc chị có một ngày sinh nhật thật vui. Em thương chị nhiều! ♡'
  ].map(function (line) { return line.normalize('NFC'); });

  var letterNodes = [];
  var lineIndex = 0;
  var characterIndex = 0;
  var letters = [];
  function completeLetter() {
    var finishBtn = document.getElementById('finish-letter');
    if (finishBtn) finishBtn.hidden = true;
    var loveLetter = document.querySelector('.love-letter');
    if (loveLetter) loveLetter.classList.add('letter-complete');
    var replayBtn = document.getElementById('replay-btn');
    if (replayBtn) replayBtn.hidden = false;
  }

  function typeNextCharacter() {
    if (lineIndex >= letters.length) {
      completeLetter();
      return;
    }
    if (characterIndex >= letters[lineIndex].length) {
      lineIndex++;
      characterIndex = 0;
      // Gently keep active line visible if it reaches bottom of card, preserving top of letter
      if (lineIndex < letters.length && letterNodes[lineIndex]) {
        var loveLetter = document.querySelector('.love-letter');
        var lineP = letterNodes[lineIndex].parentElement;
        if (loveLetter && lineP) {
          var letterBox = loveLetter.getBoundingClientRect();
          var lineBox = lineP.getBoundingClientRect();
          if (lineBox.bottom > letterBox.bottom - 15) {
            loveLetter.scrollTop += (lineBox.bottom - letterBox.bottom + 25);
          }
        }
      }
      typingTimer = setTimeout(typeNextCharacter, 260);
      return;
    }
    var span = document.createElement('span');
    span.className = 'ink-character';
    span.textContent = letters[lineIndex][characterIndex++];
    letterNodes[lineIndex].appendChild(span);
    typingTimer = setTimeout(typeNextCharacter, 27);
  }

  function finishLetter() {
    clearTimeout(typingTimer);
    lineIndex = letters.length;
    letterNodes.forEach(function (node, index) { node.textContent = letterLines[index]; });
    completeLetter();
  }
  document.getElementById('finish-letter').addEventListener('click', finishLetter);

  var replayBtn = document.getElementById('replay-btn');
  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      document.body.style.transition = 'opacity 0.5s ease';
      document.body.style.opacity = '0';
      setTimeout(function () {
        window.location.reload();
      }, 500);
    });
  }

  function lightLetterBackground() {
    var atmosphere = document.getElementById('letter-atmosphere');
    if (atmosphere.children.length) return;
    var starCount = innerWidth < 620 ? 36 : 60;
    for (var starIndex = 0; starIndex < starCount; starIndex++) {
      var star = document.createElement('span');
      star.className = 'letter-star' + (starIndex % 5 === 0 ? ' glint' : '');
      star.style.setProperty('--x', (2 + Math.random() * 96) + '%');
      star.style.setProperty('--y', (2 + Math.random() * 96) + '%');
      star.style.setProperty('--size', (1 + Math.random() * 2) + 'px');
      star.style.setProperty('--duration', (3 + Math.random() * 4) + 's');
      star.style.setProperty('--delay', (-Math.random() * 7) + 's');
      atmosphere.appendChild(star);
    }
  }

  function showLetter() {
    if (api.letterStarted) return;
    api.letterStarted = true;
    lightLetterBackground();
    var letterContainer = document.querySelector('.love-letter');
    if (letterContainer) letterContainer.scrollTop = 0;
    document.body.classList.add('letter-active');
    document.getElementById('birthday').setAttribute('aria-hidden', 'true');
    document.getElementById('letter-scene').setAttribute('aria-hidden', 'false');
    document.getElementById('letter-accessible').textContent = letterLines.join('\n');
    var segmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter('vi', { granularity: 'grapheme' }) : null;
    letters = letterLines.map(function (line) {
      return segmenter ? Array.from(segmenter.segment(line), function (part) { return part.segment; }) : Array.from(line);
    });
    letterNodes = letterLines.map(function (text) {
      var line = document.createElement('p');
      var reserve = document.createElement('span');
      reserve.className = 'line-reserve';
      reserve.textContent = text;
      var typed = document.createElement('span');
      typed.className = 'typed-line';
      line.appendChild(reserve);
      line.appendChild(typed);
      document.getElementById('letter-text').appendChild(line);
      return typed;
    });
    typingTimer = setTimeout(typeNextCharacter, 1100);
    memoriesRunning = true;
    // Four slots rotate about 1.6 seconds apart; each image holds clear for four seconds.
    for (var slot = 0; slot < 4; slot++) scheduleMemory(slot, slot * 1600);
  }

  function scheduleMemory(slot, delay) {
    if (!memoriesRunning || !photos.length) return;
    memoryTimers[slot] = setTimeout(function () { showMemory(slot); }, delay);
  }

  function showMemory(slot) {
    if (!memoriesRunning || !photos.length || !api.letterStarted) return;
    if (document.hidden) { scheduleMemory(slot, 800); return; }
    var index = photoIndex++;
    var frame = document.createElement('figure');
    frame.className = 'memory-photo memory-slot-' + slot;
    var image = document.createElement('img');
    image.alt = '';
    image.decoding = 'async';
    frame.style.setProperty('--tilt', (slot % 2 ? 4 : -4) + 'deg');
    var retired = false;
    function nextMemory() {
      if (retired) return;
      retired = true;
      frame.remove();
      scheduleMemory(slot, 100);
    }
    image.addEventListener('load', function () {
      if (!memoriesRunning) return;
      frame.appendChild(image);
      document.getElementById('memory-photos').appendChild(frame);
      frame.addEventListener('animationend', nextMemory, { once: true });
      // Also clean up if animations are disabled by the visitor's stylesheet.
      setTimeout(nextMemory, 6600);
    }, { once: true });
    image.addEventListener('error', nextMemory, { once: true });
    image.src = photos[index % photos.length];
  }

  window.addEventListener('pagehide', function () {
    clearTimeout(sceneTimer);
    clearTimeout(typingTimer);
    memoriesRunning = false;
    memoryTimers.forEach(clearTimeout);
  });
})();

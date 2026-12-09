(function () {
  'use strict';

  var config = window.BIRTHDAY_MEDIA || {};
  var photos = (config.images || []).slice();
  var song = document.getElementById('love-song');
  var musicButton = document.getElementById('music-toggle');
  var blowButton = document.getElementById('blow-candle');
  var songPlaying = false;
  var songWanted = false;
  var songStart = Math.max(0, Number(config.songStart) || 35);
  var songPrepared = false;
  var songObjectUrl;
  var songLoading;
  var volumeAnimation;
  var sceneTimer;
  var memoryTimers = [];
  var memoriesRunning = false;
  var photoIndex = 0;
  var typingTimer;
  // Load the complete local MP3 so seeking also works on Python's static server.
  function prepareSong() {
    if (!songLoading) songLoading = (async function () {
      var response = await fetch(config.song || 'assets/ordinary.mp3');
      if (!response.ok) throw new Error('MP3 HTTP ' + response.status);
      var blob = await response.blob();
      songObjectUrl = URL.createObjectURL(blob);
      await new Promise(function (resolve, reject) {
        song.addEventListener('loadedmetadata', resolve, { once: true });
        song.addEventListener('error', reject, { once: true });
        song.src = songObjectUrl;
        song.preload = 'auto';
        song.loop = false;
        song.load();
      });
      songPrepared = true;
      song.currentTime = Math.min(songStart, Math.max(0, song.duration - 1));
    })().catch(function (error) {
      songLoading = null;
      throw error;
    });
    return songLoading;
  }
  // Begin loading before the heart animation, rather than waiting for the candle.
  prepareSong().catch(function () { });
  song.addEventListener('ended', function () {
    if (songWanted) { song.currentTime = songStart; playSong(); }
  });

  var api = window.BirthdayScenes = {
    candleBlown: false,
    letterStarted: false,
    enableCandle: enableCandle,
    toggleSong: toggleSong
  };

  // Photos ship with the project; no browser storage or file selection is needed.

  function enableCandle() {
    if (api.candleBlown) return;
    blowButton.hidden = false;
    document.getElementById('candle-hint').hidden = false;
  }

  function updateSongButton() {
    musicButton.setAttribute('aria-pressed', String(songPlaying));
    musicButton.textContent = songPlaying ? '♫ Tắt nhạc' : '♫ Phát Ordinary';
  }

  function fadeSongIn() {
    cancelAnimationFrame(volumeAnimation);
    var startedAt = performance.now();
    var initialVolume = song.volume;
    function step(now) {
      if (!songWanted || song.paused) return;
      var progress = Math.min(1, (now - startedAt) / 5000);
      var eased = progress * progress * (3 - 2 * progress);
      song.volume = initialVolume + (.65 - initialVolume) * eased;
      if (progress < 1) volumeAnimation = requestAnimationFrame(step);
    }
    volumeAnimation = requestAnimationFrame(step);
  }

  async function playSong() {
    songWanted = true;
    try {
      await prepareSong();
      if (!songWanted) return;
      song.muted = false;
      song.volume = api.letterStarted ? .06 : 0;
      await song.play();
      songPlaying = !song.paused;
      window.musicEnabled = songPlaying;
      updateSongButton();
      if (api.letterStarted && songPlaying) fadeSongIn();
    } catch (error) {
      songPlaying = false;
      updateSongButton();
      musicButton.textContent = '\u266b B\u1ea5m \u0111\u1ec3 ph\u00e1t nh\u1ea1c';
      console.error('Could not play local birthday MP3:', error);
    }
  }

  function toggleSong() {
    if (songPlaying || (songWanted && !songPrepared)) {
      songWanted = false;
      cancelAnimationFrame(volumeAnimation);
      song.pause();
      songPlaying = false;
      window.musicEnabled = false;
      updateSongButton();
    } else playSong();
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

    // Stop the music box and start the vocal track within the candle click.
    clearInterval(window.musicTimer);
    window.musicTimer = null;
    window.musicEnabled = false;
    if (window.audioContext) window.audioContext.suspend().catch(function () { });
    if (songPrepared) song.currentTime = songStart;
    playSong();
    sceneTimer = setTimeout(showLetter, 3000);
  });

  var letterLines = [
    'Chúc chị yêu tuổi mới vui vẻ, luôn hạnh phúc và cười thật nhiều nhen!',
    'Em mong chị sẽ bớt lo toan, muộn phiền. Có chuyện gì thì cứ chia sẻ với em, chị đừng phải suy nghĩ hay gồng gánh quá nhiều nha.',
    'Mong chị tuổi mới luôn bình an và có thật là nhiều xiền nháaa!',
    'Happy birthday chị iuuu! ♡'
  ].map(function (line) { return line.normalize('NFC'); });

  var letterNodes = [];
  var lineIndex = 0;
  var characterIndex = 0;
  var letters = [];
  var endingTimer, pairTimer, pairSwapTimer;
  function completeLetter() {
    var finishBtn = document.getElementById('finish-letter');
    if (finishBtn) finishBtn.hidden = true;
    var loveLetter = document.querySelector('.love-letter');
    if (loveLetter) loveLetter.classList.add('letter-complete');
    var replayBtn = document.getElementById('replay-btn');
    if (!endingTimer) endingTimer = setTimeout(showFinalMemories, 4200);
  }

  function showFinalMemories() {
    memoriesRunning = false;
    memoryTimers.forEach(clearTimeout);
    document.getElementById('memory-photos').replaceChildren();
    document.querySelector('.love-letter').style.display = 'none';
    var ending = document.getElementById('final-memories');
    ending.hidden = false;
    var orbit = document.getElementById('memory-orbit');
    var featured = Array.from(ending.querySelectorAll('.final-pair img'), function(img) { return img.getAttribute('src'); });
    var small = photos.filter(function(src) { return featured.indexOf(src) === -1; });
    small.forEach(function(src, i) {
      var frame = document.createElement('figure');
      var img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.decoding = 'async';
      frame.appendChild(img);
      frame.style.setProperty('--phase', i / small.length);
      frame.style.setProperty('--delay', (-i / small.length * 75) + 's');
      orbit.appendChild(frame);
    });
    var frames = Array.from(orbit.children);
    var started = performance.now();
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function moveHeart(now) {
      if (!ending.isConnected || ending.hidden) return;
      var w = orbit.clientWidth, h = orbit.clientHeight;
      var rx = Math.max(1, (w - (w < 620 ? 64 : 120))/2);
      var ry = Math.max(1, (h - 155)/2);
      frames.forEach(function(frame,i) {
        var t = ((reduce ? 0 : (now-started)/75000) + i/frames.length)*Math.PI*2;
        var x = w/2 + rx*Math.pow(Math.sin(t),3);
        var y = h*.46 - ry*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/15;
        frame.style.transform = 'translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';
      });
      if (!reduce) requestAnimationFrame(moveHeart);
    }
    requestAnimationFrame(moveHeart);
    requestAnimationFrame(function(){ ending.classList.add('visible'); });
    var pairs = Array.from(ending.querySelectorAll('.final-pair'));
    function advancePair(index, fadeInDuration) {
      if (index + 1 >= pairs.length) {
        pairTimer = setTimeout(function() {
          // Fade the entire ending, including the orbit, together.
          ending.classList.add('ending-fade-out');
          var replay = document.getElementById('replay-btn');
          replay.style.transition = 'opacity 1.6s ease';
          replay.style.opacity = '0';
          replay.disabled = true;
          pairSwapTimer = setTimeout(function() {
            window.location.reload();
          }, 1600);
        }, fadeInDuration + 4500);
        return;
      }
      pairTimer = setTimeout(function() {
        var current = pairs[index], next = pairs[index + 1];
        current.classList.remove('pair-fade-in');
        current.classList.add('pair-fade-out');
        pairSwapTimer = setTimeout(function() {
          current.hidden = true;
          next.hidden = false;
          next.classList.add('pair-fade-in');
          advancePair(index + 1, 1300);
        }, 1000);
      }, fadeInDuration + 3000);
    }
    advancePair(0, 1600);
    document.getElementById('replay-btn').hidden = false;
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
    if (songPrepared && songWanted) {
      song.currentTime = songStart;
      song.volume = .06;
      if (song.paused) playSong();
      else fadeSongIn();
    }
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
    clearTimeout(endingTimer);
    clearTimeout(pairTimer);
    clearTimeout(pairSwapTimer);
    clearTimeout(sceneTimer);
    clearTimeout(typingTimer);
    memoriesRunning = false;
    memoryTimers.forEach(clearTimeout);
    song.pause();
    cancelAnimationFrame(volumeAnimation);
    if (songObjectUrl) URL.revokeObjectURL(songObjectUrl);
  });
})();

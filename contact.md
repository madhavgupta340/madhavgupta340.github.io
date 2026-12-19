---
title: Contact
permalink: /contact/
description: How to get in touch with Madhav Gupta.
lead: Questions, ideas, or just want to say hi? Email is best. GIFs are welcome.
---

<dl class="contact-list">
  <div>
    <dt>Email</dt>
    <dd><a href="mailto:{{ site.author.email }}">{{ site.author.email }}</a></dd>
  </div>
  <div>
    <dt>GitHub</dt>
    <dd><a href="https://github.com/{{ site.author.github }}">github.com/{{ site.author.github }}</a></dd>
  </div>
  <div>
    <dt>Guestbook</dt>
    <dd><a href="{{ '/guestbook/' | relative_url }}">Sign the guestbook</a></dd>
  </div>
</dl>

<section class="gif-reply" data-gif-reply aria-labelledby="gif-reply-title">
  <h2 id="gif-reply-title">Reply in GIF</h2>
  <p>Words are optional. Pick a GIF, add a note if you like, and it opens your mail app with everything ready to send.</p>
  <form>
    <fieldset class="gif-reply__grid">
      <legend class="label">1 · Pick a GIF</legend>
      {% for gif in site.data.gifs %}
      <label class="gif-reply__opt">
        <input type="radio" name="gif" value="{{ gif.id }}"{% if forloop.first %} checked{% endif %}>
        <video muted loop playsinline preload="none" poster="https://media.giphy.com/media/{{ gif.id }}/480w_s.jpg" aria-hidden="true">
          <source src="https://media.giphy.com/media/{{ gif.id }}/giphy.mp4" type="video/mp4">
        </video>
        <span class="gif-reply__cap">{{ gif.caption }}</span>
      </label>
      {% endfor %}
    </fieldset>
    <p class="gif-reply__field">
      <label class="label" for="gr-paste">…or paste any GIPHY link</label>
      <input id="gr-paste" type="url" inputmode="url" placeholder="https://giphy.com/gifs/…" data-gr-paste>
      <span class="small muted" data-gr-paste-msg aria-live="polite"></span>
    </p>
    <p class="gif-reply__field">
      <label class="label" for="gr-note">2 · Add a note (optional)</label>
      <textarea id="gr-note" rows="2" maxlength="300" placeholder="hi from the internet" data-gr-note></textarea>
    </p>
    <p class="gif-reply__actions">
      <button type="submit" class="gif-reply__send">Send by email ↗</button>
      <button type="button" class="pendulum__btn" data-gr-copy>Copy GIF link</button>
    </p>
    <p class="small muted" data-gr-status role="status"></p>
  </form>
</section>
<script src="{{ '/assets/js/gif-reply.js' | relative_url }}?v={{ site.time | date: '%s' }}" defer></script>

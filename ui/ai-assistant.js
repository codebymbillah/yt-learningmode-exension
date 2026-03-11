window.AiAssistant = {
  container: null,
  videoId: null,

  init(videoId, container) {
    this.videoId = videoId;
    this.container = container;
    this.render();
  },

  render() {
    this.container.innerHTML = `
      <div style="margin-bottom: 16px;">
        <p style="color: #ccc; margin-top: 0;">Use AI to summarize or extract key points from this video.</p>
        <div class="lm-flex-row">
          <button id="lm-ai-summarize" class="lm-btn">Summarize Video</button>
          <button id="lm-ai-keypoints" class="lm-btn lm-btn-secondary">Generate Key Points</button>
        </div>
      </div>
      <div id="lm-ai-output" class="lm-ai-output" style="display: none;"></div>
    `;

    document.getElementById('lm-ai-summarize').addEventListener('click', () => this.generate('summary'));
    document.getElementById('lm-ai-keypoints').addEventListener('click', () => this.generate('keypoints'));
  },

  async generate(type) {
    const output = document.getElementById('lm-ai-output');
    output.style.display = 'block';
    output.innerHTML = '<span style="color: #888;">Analyzing video context and generating response...</span>';

    try {
      const apiKey = await StorageManager.get('groqApiKey', '');
      if (!apiKey) {
        output.innerHTML = '<span style="color: #FF0000;">Error: Groq API Key not set. Please set it in the extension options.</span>';
        return;
      }

      // Hack to grab basic context since retrieving full transcripts without server APIs is highly fragile
      const titleEl = document.querySelector('h1.ytd-watch-metadata');
      const descEl = document.querySelector('#description-inline-expander');
      
      const title = titleEl ? titleEl.textContent.trim() : 'this video';
      const description = descEl ? descEl.textContent.trim().substring(0, 500) : '';

      let prompt = '';
      if (type === 'summary') {
        prompt = `Write a short 3-sentence summary about the YouTube video titled: "${title}". Description snippet: "${description}". Be concise and focus on learning values.`;
      } else {
        prompt = `Generate 3-5 bullet points with key learning concepts for the YouTube video titled: "${title}". Description snippet: "${description}".`;
      }

      const response = await this.callGroq(apiKey, prompt);
      
      // Basic markdown to html
      const formattedResponse = response
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\s/g, '• $1 ');
      
      output.innerHTML = formattedResponse;

    } catch (err) {
      output.innerHTML = `<span style="color: #FF0000;">Failed to generate AI content: ${err.message}</span>`;
    }
  },

  async callGroq(apiKey, prompt) {
    const url = 'https://api.groq.com/openai/v1/chat/completions';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama3-8b-8192',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300
      })
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
};

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getBookById, updateBook } from "@/api/bookApi";
import BookCover from "@/components/BookCover";
import Loading from "@/components/Loading";

const MAX_STORED_COVER_BYTES = 88 * 1024;
const KEYWORD_STOP_WORDS = new Set([
  "그리고",
  "하지만",
  "위해",
  "통해",
  "하는",
  "대한",
  "에서",
  "으로",
  "하며",
  "있습니다",
  "입니다",
  "다룹니다",
  "제시합니다",
  "작품입니다",
  "도서입니다",
]);

function extractKeywords(book) {
  const fixedKeywords = Array.isArray(book.genre) ? book.genre : [];
  const candidates = `${book.title} ${book.content}`
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 2 && !KEYWORD_STOP_WORDS.has(word));
  const frequency = candidates.reduce((counts, word) => {
    counts.set(word, (counts.get(word) || 0) + 1);
    return counts;
  }, new Map());
  const rankedKeywords = [...frequency.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([word]) => word);

  return [...new Set([...fixedKeywords, ...rankedKeywords])].slice(0, 8);
}

function buildPrompt(book, keywords) {
  const sourceData = {
    id: book.id,
    title: book.title,
    author: book.author,
    genre: Array.isArray(book.genre) ? book.genre : [book.genre].filter(Boolean),
    content: book.content,
  };

  return [
    "[작품 원문 데이터 - db.json 레코드 형식]",
    JSON.stringify(sourceData, null, 2),
    "",
    "[역할]",
    "당신은 세계적인 문학 작품과 베스트셀러의 표지를 기획해 온 유명 출판사의 수석 북커버 아트디렉터입니다.",
    "단순한 삽화가 아니라, 독자가 목록에서 표지를 보자마자 작품을 클릭하고 싶도록 만드는 감성적이고 완성도 높은 출판 표지를 설계합니다.",
    "",
    "[제작 목표]",
    "- 위 작품의 제목, 장르, 집필문에 담긴 정서와 핵심 상징을 깊이 분석하세요.",
    `- 참고할 자동 추출 키워드: ${keywords.join(", ")}.`,
    "- 작품의 분위기를 한 장의 강렬한 시각적 은유로 표현하세요.",
    "- 온라인 작품 목록의 작은 썸네일에서도 눈에 띄고, 상세 화면에서는 섬세한 감정이 느껴지는 표지를 만드세요.",
    "",
    "[시각 설계 지침]",
    "- 세로형 출판 표지 구도로 제작하고, 중심 피사체와 배경 사이에 분명한 시선 흐름을 만드세요.",
    "- 장르와 서사에 어울리는 색채 팔레트, 조명, 질감, 계절감 또는 공간감을 선택하세요.",
    "- 지나치게 흔한 스톡 이미지 느낌이나 무관한 장식은 피하고, 작품 내용에서 도출된 상징을 사용하세요.",
    "- 상단 또는 여백에 제목을 배치할 수 있는 안정적인 공간을 확보하세요.",
    "- 이미지 안에 제목, 저자명, 로고 등 읽을 수 있는 문자나 워터마크는 직접 그리지 마세요.",
    "",
    "[출력 조건]",
    "전문 출판물 수준의 고해상도 표지 이미지 한 장만 생성하세요. 설명문이나 추가 텍스트는 이미지에 포함하지 마세요.",
  ].join("\n");
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("표지 이미지를 저장용으로 변환하지 못했습니다."));
    image.src = dataUrl;
  });
}

async function optimizeCoverForStorage(dataUrl) {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("이 브라우저에서는 이미지 저장 처리를 지원하지 않습니다.");
  }

  let width = 420;
  let optimizedImage = "";

  while (width >= 180) {
    canvas.width = width;
    canvas.height = Math.round(width * (image.height / image.width));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (let quality = 0.82; quality >= 0.34; quality -= 0.08) {
      optimizedImage = canvas.toDataURL("image/jpeg", quality);
      if (new Blob([optimizedImage]).size <= MAX_STORED_COVER_BYTES) {
        return optimizedImage;
      }
    }

    width = Math.round(width * 0.8);
  }

  return optimizedImage;
}

function BookCoverPage({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [keywords, setKeywords] = useState([]);
  const [apiKey, setApiKey] = useState("");
  const [prompt, setPrompt] = useState("");
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [status, setStatus] = useState("idle");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBook() {
      try {
        const data = await getBookById(id);
        const extractedKeywords = extractKeywords(data);
        setBook(data);
        setKeywords(extractedKeywords);
        setPrompt(buildPrompt(data, extractedKeywords));
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    loadBook();
  }, [id]);

  const handleGenerate = async () => {
    if (!apiKey.trim()) {
      setError("OpenAI API Key를 입력해주세요.");
      return;
    }
    if (!prompt.trim()) {
      setError("표지 생성 프롬프트를 입력해주세요.");
      return;
    }

    try {
      setStatus("loading");
      setGeneratedUrl("");
      setError("");

      const response = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: "gpt-image-2",
          prompt: prompt.trim(),
          n: 1,
          size: "1024x1536",
          quality: "medium",
          output_format: "png",
        }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error?.message || "표지 이미지 생성에 실패했습니다.");
      }

      const result = await response.json();
      const base64Image = result.data?.[0]?.b64_json;
      if (!base64Image) throw new Error("생성된 이미지 데이터를 받지 못했습니다.");

      setGeneratedUrl(`data:image/png;base64,${base64Image}`);
      setStatus("done");
    } catch (generateError) {
      setError(generateError.message);
      setStatus("error");
    }
  };

  const handleSave = async () => {
    if (!generatedUrl) return;

    try {
      setSaving(true);
      setError("");
      const optimizedCover = await optimizeCoverForStorage(generatedUrl);
      await updateBook(id, { coverImageUrl: optimizedCover });
      navigate(`/books/${id}`);
    } catch (saveError) {
      setError(saveError.message);
      setSaving(false);
    }
  };

  if (!book && !error) return <div className="container page-state">작품 정보를 불러오는 중입니다.</div>;
  if (!book) {
    return (
      <div className="container page-state error">
        <p>{error}</p>
        <Link className="button button-secondary" to="/">목록으로 돌아가기</Link>
      </div>
    );
  }

  return (
    <section className="container page-section cover-generator">
      <div className="page-heading">
        <p className="eyebrow">{mode === "create" ? "STEP 2 OF 2" : "NEW COVER"}</p>
        <h1>{mode === "create" ? "AI 표지를 생성해 작품 공개를 완료하세요" : "AI 표지 재생성"}</h1>
        <p>{book.title} - {book.author}</p>
      </div>

      <div className="generator-layout">
        <div className="panel prompt-panel">
          <label className="field">
            <span>OpenAI API Key <strong>필수</strong></span>
            <input
              type="password"
              autoComplete="off"
              placeholder="sk-..."
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
            />
            <small className="field-help">입력한 키는 브라우저에 저장되지 않습니다.</small>
          </label>
          <label className="field">
            <span>내용 기반 AI 키워드 <strong>자동 추출</strong></span>
            <div className="keyword-list" aria-label="자동 추출 키워드">
              {keywords.map((keyword) => (
                <span className="keyword-chip" key={keyword}>{keyword}</span>
              ))}
            </div>
          </label>
          <label className="field">
            <span>한글 전문 표지 생성 프롬프트 <strong>수정 가능</strong></span>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows="29"
            />
          </label>
          {error && <p className="form-message error">{error}</p>}
          <button className="button button-primary button-wide" onClick={handleGenerate} disabled={status === "loading"}>
            {status === "loading" ? "표지를 생성하는 중..." : generatedUrl ? "다시 생성하기" : "AI 표지 생성하기"}
          </button>
          {mode === "edit" && (
            <Link className="button button-ghost button-wide" to={`/books/${id}`}>
              기존 표지 유지하고 돌아가기
            </Link>
          )}
        </div>

        <div className="panel preview-panel">
          <h2>표지 미리보기</h2>
          {status === "loading" && <Loading />}
          {status !== "loading" && generatedUrl && (
            <>
              <img className="generated-cover" src={generatedUrl} alt={`${book.title} 생성 표지 미리보기`} />
              <p className="preview-guide">
                저장 시 로컬 데이터 서버에 맞게 표지 이미지를 자동 최적화합니다.
              </p>
              <button className="button button-accent button-wide" onClick={handleSave} disabled={saving}>
                {saving ? "표지를 저장하는 중..." : "이 표지로 저장하기"}
              </button>
            </>
          )}
          {status !== "loading" && !generatedUrl && (
            <>
              <BookCover book={book} className="generated-cover preview-empty" />
              <p className="preview-guide">
                프롬프트를 다듬고 표지를 생성하면 결과를 저장하기 전에 확인할 수 있습니다.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default BookCoverPage;

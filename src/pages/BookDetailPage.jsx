import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { addBookComment, deleteBook, getBookById, increaseBookViews } from "@/api/bookApi";
import BookCover from "@/components/BookCover";

function formatDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleString("ko-KR", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const viewedBookId = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function loadBook() {
      try {
        const data = await getBookById(id);
        if (cancelled) return;

        if (viewedBookId.current !== id) {
          viewedBookId.current = id;

          try {
            const viewedBook = await increaseBookViews(id, data.views);
            if (!cancelled) setBook(viewedBook);
          } catch {
            if (!cancelled) setBook(data);
          }
        } else {
          setBook(data);
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBook();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm("이 작품을 삭제하시겠습니까?")) return;

    try {
      setDeleting(true);
      await deleteBook(id);
      navigate("/");
    } catch (deleteError) {
      setError(deleteError.message);
      setDeleting(false);
    }
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();
    const content = commentText.trim();

    if (!content) {
      setCommentError("코멘트를 입력해주세요.");
      return;
    }

    try {
      setSubmittingComment(true);
      setCommentError("");
      const updatedBook = await addBookComment(id, book.comments, content);
      setBook(updatedBook);
      setCommentText("");
    } catch (submitError) {
      setCommentError(submitError.message);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) return <div className="container page-state">작품 정보를 불러오는 중입니다.</div>;
  if (error || !book) {
    return (
      <div className="container page-state error">
        <p>{error || "작품을 찾을 수 없습니다."}</p>
        <Link className="button button-secondary" to="/">목록으로 돌아가기</Link>
      </div>
    );
  }

  return (
    <section className="container page-section detail-page">
      <div className="detail-toolbar">
        <Link className="back-link" to="/">목록으로</Link>
        <div className="action-row">
          <Link className="button button-secondary" to={`/edit/${id}`}>정보 수정</Link>
          <button className="button button-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? "삭제 중..." : "삭제"}
          </button>
        </div>
      </div>

      <div className="detail-layout">
        <div className="cover-column">
          <BookCover book={book} className="detail-cover" />
          <Link className="button button-accent button-wide" to={`/edit/cover/${id}`}>
            AI 표지 {book.coverImageUrl ? "재생성" : "생성"}하기
          </Link>
        </div>
        <article className="panel detail-content">
          <div className="chip-row">
            {book.genre?.map((genre) => <span className="chip" key={genre}>{genre}</span>)}
          </div>
          <h1>{book.title}</h1>
          <p className="detail-author">{book.author}</p>
          <dl className="book-meta">
            <div><dt>등록일</dt><dd>{formatDate(book.createdAt)}</dd></div>
            <div><dt>최근 수정</dt><dd>{formatDate(book.updatedAt)}</dd></div>
            <div><dt>조회수</dt><dd>{Number(book.views || 0).toLocaleString("ko-KR")}회</dd></div>
          </dl>
          <div className="description">
            <h2>집필문</h2>
            {book.content.split("\n").map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </article>
      </div>

      <section className="panel comment-section" aria-label="작품 코멘트">
        <div className="comment-heading">
          <div>
            <p className="eyebrow">REACTION</p>
            <h2>표지와 작품에 대한 코멘트</h2>
          </div>
          <span>{book.comments?.length || 0}개</span>
        </div>
        <p className="comment-guide">AI 표지와 집필문을 본 느낌, 클릭하고 싶었던 이유를 남겨주세요.</p>
        <form className="comment-form" onSubmit={handleCommentSubmit}>
          <label className="field">
            <span className="sr-only">코멘트 입력</span>
            <textarea
              value={commentText}
              onChange={(event) => {
                setCommentText(event.target.value);
                setCommentError("");
              }}
              rows="3"
              maxLength="300"
              placeholder="예: 제목의 분위기와 잘 어울려서 읽어보고 싶어요."
              aria-invalid={Boolean(commentError)}
            />
          </label>
          <div className="comment-submit-row">
            <small>{commentText.length}/300</small>
            <button className="button button-primary" type="submit" disabled={submittingComment}>
              {submittingComment ? "등록 중..." : "코멘트 등록"}
            </button>
          </div>
          {commentError && <p className="form-message error">{commentError}</p>}
        </form>
        <div className="comment-list">
          {!book.comments?.length && (
            <p className="comment-empty">아직 코멘트가 없습니다. 첫 의견을 남겨보세요.</p>
          )}
          {book.comments?.map((comment) => (
            <article className="comment-item" key={comment.id}>
              <p>{comment.content}</p>
              <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}

export default BookDetailPage;

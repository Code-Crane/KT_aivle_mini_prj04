import { Link, NavLink } from "react-router-dom";

function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" to="/" aria-label="작가의 산책 홈">
          <span className="brand-mark">AI</span>
          <span>
            <strong>작가의 산책</strong>
            <small>걷기가 서재</small>
          </span>
        </Link>
        <nav className="site-nav" aria-label="주요 메뉴">
          <NavLink to="/">작품 목록</NavLink>
          <Link className="button button-primary" to="/create">
            새 작품 등록
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Header;

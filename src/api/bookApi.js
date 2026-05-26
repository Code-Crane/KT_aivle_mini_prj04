const BASE_URL = "http://localhost:4000/books";

const getTimestamp = () => new Date().toISOString();

async function request(url, options, failureMessage) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(failureMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function getBooks() {
  return request(BASE_URL, undefined, "작품 목록을 불러오지 못했습니다.");
}

export function getBookById(id) {
  return request(`${BASE_URL}/${id}`, undefined, "작품 정보를 불러오지 못했습니다.");
}

export function createBook(bookData) {
  const now = getTimestamp();

  return request(
    BASE_URL,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...bookData,
        coverImageUrl: "",
        createdAt: now,
        updatedAt: now,
        views: 0,
        likes: 0,
        comments: [],
      }),
    },
    "작품 등록에 실패했습니다.",
  );
}

export function updateBook(id, changes) {
  return request(
    `${BASE_URL}/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...changes,
        updatedAt: getTimestamp(),
      }),
    },
    "작품 수정에 실패했습니다.",
  );
}

export function increaseBookViews(id, currentViews) {
  return request(
    `${BASE_URL}/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        views: Number(currentViews || 0) + 1,
      }),
    },
    "조회수를 반영하지 못했습니다.",
  );
}

export function addBookComment(id, currentComments, content) {
  const comment = {
    id: crypto.randomUUID(),
    content,
    createdAt: getTimestamp(),
  };

  return request(
    `${BASE_URL}/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        comments: [comment, ...(Array.isArray(currentComments) ? currentComments : [])],
      }),
    },
    "코멘트를 저장하지 못했습니다.",
  );
}

export async function deleteBook(id) {
  await request(
    `${BASE_URL}/${id}`,
    { method: "DELETE" },
    "작품 삭제에 실패했습니다.",
  );
}

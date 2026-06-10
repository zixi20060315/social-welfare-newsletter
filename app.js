import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import {
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const sampleNewsletters = [
  {
    id: "sample-2026-06",
    title: "2026년 6월 사회복지학과 뉴스레터",
    summary: "현장실습 소식, 학생회 활동, 지역사회 연계 프로그램을 담았습니다.",
    publishedAt: "2026-06-01",
    pdfUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  },
  {
    id: "sample-2026-05",
    title: "2026년 5월 사회복지학과 뉴스레터",
    summary: "학술 세미나와 졸업생 인터뷰, 비교과 프로그램 안내를 확인하세요.",
    publishedAt: "2026-05-01",
    pdfUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  },
  {
    id: "sample-2026-04",
    title: "2026년 4월 사회복지학과 뉴스레터",
    summary: "복지 현장 탐방과 동아리 활동, 학과 공지 사항을 정리했습니다.",
    publishedAt: "2026-04-01",
    pdfUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  },
];

let db;
let storage;
let auth;
let firebaseReady = false;
let newsletters = [];

const appRoot = document.querySelector("#app");

try {
  firebaseReady = !firebaseConfig.apiKey.startsWith("YOUR_");
  if (firebaseReady) {
    const firebaseApp = initializeApp(firebaseConfig);
    db = getFirestore(firebaseApp);
    storage = getStorage(firebaseApp);
    auth = getAuth(firebaseApp);
  }
} catch (error) {
  console.warn("Firebase is not configured yet.", error);
}

const formatDate = (dateString) =>
  new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(dateString));

const sortByDate = (items) =>
  [...items].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

async function loadNewsletters() {
  if (!firebaseReady) {
    newsletters = sortByDate(sampleNewsletters);
    return newsletters;
  }

  const snapshot = await getDocs(
    query(collection(db, "newsletters"), orderBy("publishedAt", "desc")),
  );
  newsletters = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  return newsletters;
}

function cloneTemplate(id) {
  const template = document.querySelector(`#${id}`);
  appRoot.replaceChildren(template.content.cloneNode(true));
}

function renderHome() {
  cloneTemplate("home-template");
  renderNewsletterSections(newsletters);
  document.querySelector("#search-input").addEventListener("input", (event) => {
    const keyword = event.target.value.trim().toLowerCase();
    const filtered = newsletters.filter((item) =>
      [item.title, item.summary, item.publishedAt]
        .join(" ")
        .toLowerCase()
        .includes(keyword),
    );
    renderNewsletterSections(filtered);
  });
}

function renderNewsletterSections(items) {
  const latestCard = document.querySelector("#latest-card");
  const list = document.querySelector("#newsletter-list");
  const sorted = sortByDate(items);
  const latest = sorted[0];

  if (!latest) {
    latestCard.className = "empty-state";
    latestCard.textContent = "검색 결과가 없습니다.";
    list.innerHTML = "";
    return;
  }

  latestCard.className = "latest-card";
  latestCard.innerHTML = `
    <div>
      <span class="meta">${formatDate(latest.publishedAt)}</span>
      <h3>${latest.title}</h3>
      <p>${latest.summary}</p>
    </div>
    <a class="issue-button" href="#/newsletter/${latest.id}">읽기</a>
  `;

  list.innerHTML = sorted
    .map(
      (item) => `
        <article class="newsletter-item">
          <div>
            <span class="meta">${formatDate(item.publishedAt)}</span>
            <h3>${item.title}</h3>
            <p>${item.summary}</p>
          </div>
          <a class="issue-button" href="#/newsletter/${item.id}">PDF 보기</a>
        </article>
      `,
    )
    .join("");
}

function renderDetail(id) {
  cloneTemplate("detail-template");
  const item = newsletters.find((newsletter) => newsletter.id === id);
  const content = document.querySelector("#detail-content");

  if (!item) {
    content.innerHTML = `<div class="empty-state">뉴스레터를 찾을 수 없습니다.</div>`;
    return;
  }

  content.innerHTML = `
    <article>
      <header class="detail-header">
        <h1>${item.title}</h1>
        <p class="detail-meta">게시일 · ${formatDate(item.publishedAt)}</p>
      </header>
      <iframe class="pdf-frame" title="${item.title} PDF 온라인 보기" src="${item.pdfUrl}"></iframe>
    </article>
  `;
}

function renderAdmin() {
  cloneTemplate("admin-template");
  const loginForm = document.querySelector("#login-form");
  const loginStatus = document.querySelector("#login-status");
  const adminPanel = document.querySelector("#admin-panel");

  if (!firebaseReady) {
    loginStatus.textContent = "Firebase 설정값을 app.js에 입력하면 관리자 기능이 활성화됩니다.";
    return;
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    loginStatus.textContent = "로그인 중입니다.";
    try {
      await signInWithEmailAndPassword(
        auth,
        formData.get("email"),
        formData.get("password"),
      );
      loginStatus.textContent = "로그인되었습니다.";
    } catch (error) {
      loginStatus.textContent = `로그인 실패: ${error.message}`;
    }
  });

  onAuthStateChanged(auth, (user) => {
    adminPanel.hidden = !user;
    if (user) {
      loginForm.hidden = true;
      renderAdminList();
      bindUploadForm();
    }
  });
}

function bindUploadForm() {
  const uploadForm = document.querySelector("#upload-form");
  const resetButton = document.querySelector("#reset-form");
  const status = document.querySelector("#upload-status");

  resetButton.addEventListener("click", () => {
    uploadForm.reset();
    uploadForm.elements.id.value = "";
    status.textContent = "";
  });

  uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(uploadForm);
    const id = formData.get("id");
    const file = formData.get("pdf");
    status.textContent = "저장 중입니다.";

    try {
      let pdfUrl = id ? newsletters.find((item) => item.id === id)?.pdfUrl : "";
      if (file && file.size > 0) {
        const fileRef = ref(storage, `newsletters/${Date.now()}-${file.name}`);
        await uploadBytes(fileRef, file);
        pdfUrl = await getDownloadURL(fileRef);
      }

      const payload = {
        title: formData.get("title"),
        summary: formData.get("summary"),
        publishedAt: formData.get("publishedAt"),
        pdfUrl,
        updatedAt: serverTimestamp(),
      };

      if (id) {
        await updateDoc(doc(db, "newsletters", id), payload);
      } else {
        await addDoc(collection(db, "newsletters"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      uploadForm.reset();
      await loadNewsletters();
      renderAdminList();
      status.textContent = "저장되었습니다.";
    } catch (error) {
      status.textContent = `저장 실패: ${error.message}`;
    }
  });
}

function renderAdminList() {
  const adminList = document.querySelector("#admin-list");
  adminList.innerHTML = newsletters
    .map(
      (item) => `
        <article class="admin-item">
          <div>
            <h3>${item.title}</h3>
            <p class="detail-meta">${formatDate(item.publishedAt)}</p>
          </div>
          <div class="admin-actions">
            <button type="button" data-edit="${item.id}" class="secondary">수정</button>
            <button type="button" data-delete="${item.id}">삭제</button>
          </div>
        </article>
      `,
    )
    .join("");

  adminList.querySelectorAll("[data-edit]").forEach((button) => {
    button.addEventListener("click", () => fillEditForm(button.dataset.edit));
  });

  adminList.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteNewsletter(button.dataset.delete));
  });
}

function fillEditForm(id) {
  const item = newsletters.find((newsletter) => newsletter.id === id);
  const uploadForm = document.querySelector("#upload-form");
  uploadForm.elements.id.value = item.id;
  uploadForm.elements.title.value = item.title;
  uploadForm.elements.summary.value = item.summary;
  uploadForm.elements.publishedAt.value = item.publishedAt;
  uploadForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteNewsletter(id) {
  if (!confirm("이 뉴스레터를 삭제하시겠습니까?")) return;
  await deleteDoc(doc(db, "newsletters", id));
  await loadNewsletters();
  renderAdminList();
}

async function route() {
  await loadNewsletters();
  const hash = window.location.hash || "#/";
  const [, path, id] = hash.split("/");

  if (path === "newsletter") {
    renderDetail(id);
  } else if (path === "admin") {
    renderAdmin();
  } else {
    renderHome();
  }
}

window.addEventListener("hashchange", route);
route();

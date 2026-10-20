from __future__ import annotations

from app.extractor import extract_from_html


SAMPLE_HTML = """
<!doctype html>
<html lang="en">
  <head>
    <title>City opens new transit line | Sample Daily</title>
    <link rel="canonical" href="https://news.example.org/transit-line?utm_source=rss" />
    <meta property="og:title" content="City opens new transit line" />
    <meta property="og:site_name" content="Sample Daily" />
    <meta name="author" content="Alex Example" />
    <meta property="article:published_time" content="2026-10-19T08:30:00Z" />
    <meta name="description" content="A short publisher-supplied summary of the new line." />
  </head>
  <body>
    <nav>Home World Sports Subscribe</nav>
    <div class="cookie-banner">We use cookies. Accept all?</div>
    <main>
      <article>
        <h1>City opens new transit line</h1>
        <p>The new line connects the north and south sides of the city.</p>
        <p>Service begins next Monday, according to the transit authority.</p>
      </article>
    </main>
    <aside class="newsletter">Sign up for our newsletter</aside>
    <footer>Copyright Sample Daily</footer>
    <script>window.tracking = true;</script>
  </body>
</html>
"""


def test_extracts_metadata_and_cleans_boilerplate() -> None:
    article = extract_from_html(SAMPLE_HTML, "https://news.example.org/transit-line")

    assert article.title == "City opens new transit line"
    assert article.publisher == "Sample Daily"
    assert article.author == "Alex Example"
    assert article.canonical_url == "https://news.example.org/transit-line"
    assert article.published_at is not None
    assert article.summary == "A short publisher-supplied summary of the new line."
    assert article.text is not None
    assert "connects the north and south sides" in article.text
    assert "cookies" not in article.text.lower()
    assert "newsletter" not in article.text.lower()
    assert "window.tracking" not in article.text


def test_requires_a_title() -> None:
    try:
        extract_from_html("<html><body>No title here</body></html>", "https://example.org/x")
    except Exception as exc:
        assert "title" in str(exc).lower()
    else:
        raise AssertionError("Expected extraction to fail without a title")

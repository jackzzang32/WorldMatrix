"""Exercise the shipped HTML and the V0.4 reference on an isolated local origin."""
import json
import shutil
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class PagesHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        # Mirror the repository subpath of a GitHub Pages project site.
        if not self.path.startswith("/WorldMatrix/"):
            return self.send_error(404)
        self.path = self.path.removeprefix("/WorldMatrix")
        super().do_GET()

    def log_message(self, *args):
        pass


class WorldMatrix(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(PagesHandler, directory=ROOT))
        Thread(target=server.serve_forever, daemon=True).start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        cls.url = f"http://127.0.0.1:{server.server_port}/WorldMatrix/"
        pw = sync_playwright().start()
        cls.addClassCleanup(pw.stop)
        cls.browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.errors = []
        self.context = self.browser.new_context(permissions=["clipboard-read", "clipboard-write"])
        self.addCleanup(self.context.close)
        self.context.set_default_timeout(4000)
        self.page = self.open_page()

    def open_page(self, name=""):
        page = self.context.new_page()
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.assertTrue(page.goto(self.url + name).ok)
        expect(page.locator("#best")).to_have_text("중세 판타지")
        return page

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def test_reference_results(self):
        reference = self.open_page("WorldMatrix_v0.4.html")
        # Compare all displayed results, including unrounded bar widths and SVG geometry.
        snapshot = """() => {
          const byId = id => document.getElementById(id)
          byId('toggle').click()
          const result = Object.fromEntries([
            'best','bestScore','bestEn','bestDesc','why','ranks','allRanks','allThemes',
            'radar','compoundTitle','compoundDetail','chips','priorityCount','contextCount',
            'documentedCount','checks'
          ].map(id => [id,byId(id).innerHTML]))
          byId('rankDialog').close()
          return result
        }"""
        for preset in range(-1, 6):
            if preset >= 0:
                for page in [reference, self.page]:
                    page.locator("#presets button").nth(preset).click()
            self.assertEqual(reference.evaluate(snapshot), self.page.evaluate(snapshot))
        self.assertEqual(self.page.locator("#allRanks .rank").count(), 30)
        self.assertEqual(self.page.locator("#allThemes .themeRow").count(), 10)

        # Include every profile, trigger every check, and test full context and tone.
        profiles = reference.evaluate("genres.map(g=>g.p)")
        profiles += [[0]*8, [100]*8, [90, 90, 90, 10, 90, 90, 90, 10], [80, 20, 50, 95, 5, 50, 50, 50]]
        for values in profiles:
            for page in [reference, self.page]:
                page.evaluate("""values => {
                    document.querySelectorAll('.num input').forEach((n,i) => {
                      n.value=values[i]; n.dispatchEvent(new Event('input'))
                    })
                    document.querySelectorAll('#contextOptions input:not(:checked)').forEach(n=>n.click())
                    document.getElementById('tone').value='dark'
                    document.getElementById('tone').dispatchEvent(new Event('change'))
                }""", values)
            self.assertEqual(reference.evaluate(snapshot), self.page.evaluate(snapshot), values)

    def test_responsive_layout(self):
        p = self.page
        for width, height in [(320, 640), (390, 844), (800, 900), (1100, 720),
                              (1280, 720), (1366, 768), (1440, 900), (1920, 1080)]:
            p.set_viewport_size({"width": width, "height": height})
            p.reload()
            p.evaluate("document.fonts.ready")
            for index in range(-1, 6):
                with self.subTest(width=width, preset=index):
                    if index >= 0:
                        p.locator("#presets button").nth(index).evaluate("b => b.click()")
                    size = p.evaluate("""() => {
                        const doc = document.documentElement;
                        const left = s => document.querySelector(s).getBoundingClientRect().left;
                        return [doc.scrollWidth, doc.scrollHeight,
                            left('#axes'), left('#compoundTitle'), left('#chips')];
                    }""")
                    self.assertLessEqual(size[0], width)
                    if width >= 1100:
                        self.assertLessEqual(size[1], height)
                        self.assertLess(size[2], size[3])
                        self.assertLess(size[3], size[4])

    def test_controls_and_dialogs(self):
        p = self.page
        for i in range(8):
            slider = p.locator(f"#range{i}")
            number = p.locator(".num input").nth(i)
            slider.press("Home")
            expect(number).to_have_value("0")
            center = p.locator("#radar circle").nth(i)
            expect(center).to_have_attribute("cx", "220")
            expect(center).to_have_attribute("cy", "150")
            slider.press("End")
            expect(number).to_have_value("100")
            number.fill("23")
            expect(slider).to_have_value("23")
        p.locator("#reset").click()
        p.select_option("#tone", "dark")
        expect(p.locator("#compoundTitle")).to_contain_text("다크 판타지")
        before = p.locator("#ranks").inner_html()
        p.click("#contextButton")
        p.check('input[value="epic"]')
        p.click("#contextDialog [data-close]")
        expect(p.locator("#compoundTitle")).to_contain_text("에픽 판타지")
        self.assertEqual(before, p.locator("#ranks").inner_html())
        for dialog in ("genreHelp", "checkHelp"):
            p.click(f'[data-dialog="{dialog}"]')
            expect(p.locator("#" + dialog)).to_be_visible()
            p.click(f"#{dialog} [data-close]")
        p.click("#toggle")
        expect(p.locator("#rankDialog")).to_be_visible()
        p.keyboard.press("Escape")
        p.locator("#presets button").first.click()
        expect(p.locator("#tone")).to_have_value("none")
        expect(p.locator("#contextButton")).to_contain_text("0개")

    def test_checks_copy_and_reset(self):
        p = self.page
        for i in [2, 4]:
            p.locator(".num input").nth(i).fill("85")
        expect(p.locator("#priorityCount")).to_have_text("2")
        expect(p.locator(".question")).to_contain_text("이동·통신")
        p.fill("#reason-space-tech", "차원문으로 연결")
        expect(p.locator("#documentedCount")).to_have_text("1")
        expect(p.locator("#priorityCount")).to_have_text("1")
        p.click("#nextCheck")
        expect(p.locator("#reason-economy-tech")).to_be_visible()
        p.click("#prevCheck")
        expect(p.locator("#reason-space-tech")).to_have_value("차원문으로 연결")
        p.click("#copy")
        expect(p.locator("#status")).to_contain_text("복사했습니다")
        report = p.evaluate("navigator.clipboard.readText()")
        for item in ("차원문으로 연결", "설명 기록됨 · 검증 전", "복합 세계관", "장르 유사도"):
            self.assertIn(item, report)
        for keep in [True, False]:
            p.once("dialog", lambda d: d.dismiss() if keep else d.accept())
            p.click("#reset")
            self.assertEqual(p.locator(".num input").evaluate_all("ns=>ns.map(n=>+n.value)"), [50]*8)
            p.locator("#range2").press("End")
            p.locator("#range3").press("Home")
            expect(p.locator("#reason-space-tech")).to_have_value("차원문으로 연결" if keep else "")

    def test_projects_across_versions(self):
        old = self.open_page("WorldMatrix_v0.4.html")
        p = self.page
        old.fill("#project", "은빛 도시")
        old.select_option("#tone", "hopeful")
        old.locator("#range2").press("End")
        old.fill("#reason-space-tech", "별의 문")
        old.click("#contextButton")
        old.check('input[value="cosmic"]')
        old.click("#contextDialog [data-close]")
        old.click("#save")
        p.reload()
        p.click("#load")
        expect(p.locator("#project")).to_have_value("은빛 도시")
        expect(p.locator("#reason-space-tech")).to_have_value("별의 문")
        expect(p.locator("#tone")).to_have_value("hopeful")
        expect(p.locator("#compoundTitle")).to_contain_text("코스믹 호러")
        p.fill("#project", "은빛 도시 2")
        p.click("#save")
        old.click("#load")
        expect(old.locator("#project")).to_have_value("은빛 도시 2")
        p.click("#copy")
        expect(p.locator("#status")).to_contain_text("복사했습니다")
        original, heading, jobs = p.evaluate("navigator.clipboard.readText()").partition("\n\n추천 직업군\n")
        self.assertEqual(original, old.evaluate("report()"))
        self.assertTrue(heading)
        self.assertIn("천문 관측자", jobs)
        expect(p.locator("#occupationList")).to_contain_text("천문 관측자")
        for source, target in [(old, p), (p, old)]:
            with source.expect_download() as download:
                source.click("#export")
            file = download.value.path()
            self.assertEqual(json.loads(file.read_text(encoding="utf-8")), old.evaluate("data()"))
            target.locator("#presets button").first.click()
            with target.expect_file_chooser() as chooser:
                target.click("#import")
            chooser.value.set_files(file)
            expect(target.locator("#status")).to_have_text("프로젝트를 가져왔습니다.")
            expect(target.locator("#reason-space-tech")).to_have_value("별의 문")
            expect(target.locator("#compoundTitle")).to_contain_text("코스믹 호러")
            if target is p:
                expect(target.locator("#occupationList")).to_contain_text("천문 관측자")

    def test_occupations(self):
        p = self.page
        summary = p.locator("#occupationList")
        expect(summary.locator("dt")).to_have_count(3)
        expect(summary).to_contain_text("룬 조각가")
        expect(summary).to_contain_text("차원문 관리인")
        p.locator("#range2").press("Home")
        expect(summary).to_contain_text("수공업")
        expect(summary).not_to_contain_text("차원문 관리인")
        p.locator("#presets button").nth(4).click()
        expect(summary).to_contain_text("의체 정비사")
        p.click("#contextButton")
        p.check('input[value="dystopia"]')
        p.check('input[value="alternate"]')
        p.click("#contextDialog [data-close]")
        expect(summary).to_contain_text("검열관")
        expect(p.locator("#occupationButton")).to_contain_text("전체 4개")
        p.click('[data-dialog="occupationDialog"]')
        details = p.locator("#occupationDetails")
        expect(details.locator("section")).to_have_count(4)
        expect(details).to_contain_text("대체역사")
        expect(details).to_contain_text("사료 수집가")
        expect(details).to_contain_text("권력이 정보의 유통을 제한")
        p.click("#occupationDialog [data-close]")
        p.click("#reset")
        expect(summary).not_to_contain_text("검열관")
        expect(summary).not_to_contain_text("의체 정비사")

    def test_invalid_import_keeps_project(self):
        p = self.page
        p.fill("#project", "작업 중")
        bad_tone = {"name": "invalid", "version": 1, "values": [0]*8, "tone": ["dark"]}
        for raw in [b"{", b"{}", b"x"*1000001, json.dumps(bad_tone).encode()]:
            p.set_input_files("#file", {"name":"fail.json", "mimeType":"application/json", "buffer":raw})
            p.wait_for_function("document.getElementById('file').files.length === 0")
            expect(p.locator("#status")).to_contain_text("가져오기 실패")
            expect(p.locator("#project")).to_have_value("작업 중")
            expect(p.locator("#bestScore")).to_have_text("91%")


if __name__ == "__main__":
    unittest.main(verbosity=2)

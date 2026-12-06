import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JobDetails, { GhostHint, MatchSkills, ScoreRing } from "../JobDetails";

const JOB = { match_have: ["React", "Node.js"], match_missing: ["Go", "Kafka"], match_reason: "" };
const DETAILED_JOB = {
  ...JOB,
  id: 1,
  company: "Acme - From Sketch To Shipped Product",
  position: "Full Stack Developer",
  location: "",
  workplace_model: null,
  url: "https://example.com/job",
  description: "",
  match_score: null,
  posted_at: null,
  state: "new"
};
const TAG_WIDTH = 50;

// Gives every element a fixed layout, since jsdom doesn't lay anything out
function fakeLayout(listWidth) {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(TAG_WIDTH);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(listWidth);
}

describe("MatchSkills", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows the match reason when there are no skills to list", () => {
    render(<MatchSkills job={{ match_have: [], match_missing: [], match_reason: "Strong fit" }} />);

    expect(screen.getByText("Strong fit")).toBeInTheDocument();
  });

  it("renders nothing without skills or a reason", () => {
    const { container } = render(<MatchSkills job={{ match_have: [], match_missing: [], match_reason: "" }} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows every tag on the card when they fit on one line", () => {
    fakeLayout(1000);

    const { container } = render(<MatchSkills job={JOB} />);
    const tags = [...container.querySelectorAll("[data-tag]")];

    expect(tags.map((tag) => tag.style.display)).toEqual(["", "", "", ""]);
    expect(container.querySelector("[data-more]")).toHaveStyle({ display: "none" });
  });

  it("hides the tags that don't fit and counts them in a chip", () => {
    fakeLayout(120);

    const { container } = render(<MatchSkills job={JOB} />);
    const tags = [...container.querySelectorAll("[data-tag]")];
    const more = container.querySelector("[data-more]");

    expect(tags.map((tag) => tag.style.display)).toEqual(["", "none", "none", "none"]);
    expect(more).toHaveTextContent("+3");
    expect(more).toHaveAttribute("title", "Node.js, Go, Kafka");
  });

  it("lists the skills you have and miss in separate groups when split", () => {
    render(<MatchSkills job={JOB} split />);

    expect(screen.getByLabelText("Skills you have")).toHaveTextContent("React");
    expect(screen.getByLabelText("Skills you're missing")).toHaveTextContent("Kafka");
  });
});

describe("JobDetails", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the company with its full name on hover, followed by the posting link", () => {
    render(<JobDetails job={DETAILED_JOB} onClose={() => {}} />);
    const name = screen.getByText(DETAILED_JOB.company);

    expect(name).toHaveAttribute("title", DETAILED_JOB.company);
    expect(name.nextElementSibling).toHaveAttribute("href", DETAILED_JOB.url);
    expect(name.nextElementSibling).toHaveTextContent("View posting");
  });

  it("explains why the job may be a ghost job", () => {
    render(<JobDetails job={{ ...DETAILED_JOB, reposts: 2 }} onClose={() => {}} />);

    expect(screen.getByText("Possible ghost job: re-posted twice")).toBeInTheDocument();
  });

  it("shows no ghost job hint for a job listed recently and never re-posted", () => {
    render(<JobDetails job={{ ...DETAILED_JOB, listed_since: null, reposts: 0 }} onClose={() => {}} />);

    expect(screen.queryByText(/ghost job/i)).not.toBeInTheDocument();
  });
});

describe("GhostHint", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives the ghost a button described by a tip with the hint", () => {
    render(<GhostHint hint="Possible ghost job: open for 9 weeks" className="job-ghost-badge" />);

    expect(screen.getByRole("button", { name: "Possible ghost job" })).toHaveAccessibleDescription("Possible ghost job: open for 9 weeks");
    expect(screen.getByRole("tooltip")).toHaveClass("info-tip");
  });

  it("moves the tip back inside its card when it opens past the card's left edge", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
      return this.classList.contains("job-card") ? { left: 0, right: 300 } : { left: -40, right: 160 };
    });
    render(
      <ul>
        <li className="job-card"><GhostHint hint="Possible ghost job: re-posted once" className="job-ghost-badge" /></li>
      </ul>
    );
    act(() => screen.getByRole("button", { name: "Possible ghost job" }).focus());

    expect(screen.getByRole("tooltip").style.getPropertyValue("--tip-shift")).toBe("48px");
  });
});

describe("ScoreRing", () => {
  it("starts empty and fills up to the score", async () => {
    render(<ScoreRing score={80} />);

    const ring = screen.getByRole("img", { name: "80% match" });

    expect(ring.style.getPropertyValue("--score")).toBe("0");
    await waitFor(() => expect(ring.style.getPropertyValue("--score")).toBe("80"));
  });
});

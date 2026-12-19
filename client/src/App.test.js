import { render, screen } from "@testing-library/react";
import Login from "./pages/Login";

jest.mock("./utils/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock(
  "react-router-dom",
  () => ({
    Link: ({ children, to, ...props }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
    useNavigate: () => jest.fn(),
  }),
  { virtual: true }
);

test("renders CareerPilot login page", () => {
  render(<Login />);
  expect(
    screen.getByText(/Launch Your Career with CareerPilot/i)
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Login$/i })).toBeInTheDocument();
});

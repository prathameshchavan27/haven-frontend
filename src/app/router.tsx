import {
    createBrowserRouter,
    Navigate,
  } from "react-router-dom";

  import {
    PublicOnlyRoute,
    RequireAuth,
  } from "../features/auth/components/route-guards";
  import { ProtectedLayout } from "./protected-layout";

  export const router = createBrowserRouter([
    {
      element: <PublicOnlyRoute />,
      children: [
        {
          path: "/login",
          lazy: () =>
            import("../features/auth/pages/login-page").then((module) => ({
              Component: module.LoginPage,
            })),
        },
        {
          path: "/signup",
          lazy: () =>
            import("../features/auth/pages/signup-page").then((module) => ({
              Component: module.SignupPage,
            })),
        },
      ],
    },
    {
      // The page behind a hostel's QR code; open to everyone.
      path: "/h/:qrSlugKey",
      lazy: () =>
        import("../features/hostels/pages/hostel-board-page").then((module) => ({
          Component: module.HostelBoardPage,
        })),
    },
    {
      element: <RequireAuth />,
      children: [
        {
          element: <ProtectedLayout />,
          children: [
            {
              path: "/",
              lazy: () =>
                import("../features/home/pages/home-page").then((module) => ({
                  Component: module.HomePage,
                })),
            },
            {
              path: "/itineraries",
              lazy: () =>
                import("../features/itineraries/pages/itineraries-page").then(
                  (module) => ({ Component: module.ItinerariesPage })
                ),
            },
            {
              path: "/itineraries/new",
              lazy: () =>
                import("../features/itineraries/pages/create-itinerary-page").then(
                  (module) => ({ Component: module.CreateItineraryPage })
                ),
            },
            {
              path: "/itineraries/:itineraryId",
              lazy: () =>
                import("../features/itineraries/pages/itinerary-detail-page").then(
                  (module) => ({ Component: module.ItineraryDetailPage })
                ),
            },
            {
              path: "/hostels",
              lazy: () =>
                import("../features/hostels/pages/hostels-page").then((module) => ({
                  Component: module.HostelsPage,
                })),
            },
            {
              path: "/hostels/new",
              lazy: () =>
                import("../features/hostels/pages/create-hostel-page").then((module) => ({
                  Component: module.CreateHostelPage,
                })),
            },
            {
              path: "/hostels/:hostelId",
              lazy: () =>
                import("../features/hostels/pages/hostel-detail-page").then((module) => ({
                  Component: module.HostelDetailPage,
                })),
            },
            {
              path: "/profile",
              lazy: () =>
                import("../features/profile/pages/profile-page").then((module) => ({
                  Component: module.ProfilePage,
                })),
            },
            {
              path: "/pools",
              lazy: () =>
                import("../features/pools/pages/pools-page").then((module) => ({
                  Component: module.PoolsPage,
                })),
            },
            {
              path: "/pools/new",
              lazy: () =>
                import("../features/pools/pages/create-pool-page").then((module) => ({
                  Component: module.CreatePoolPage,
                })),
            },
            {
              path: "/pools/:poolId",
              lazy: () =>
                import("../features/pools/pages/pool-detail-page").then((module) => ({
                  Component: module.PoolDetailPage,
                })),
            },
          ],
        },
      ],
    },
    {
      path: "*",
      element: <Navigate to="/" replace />,
    },
  ]);

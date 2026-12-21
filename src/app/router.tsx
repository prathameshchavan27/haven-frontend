import { createBrowserRouter, Navigate, type RouteObject } from "react-router-dom"

import {
  AuthRedirect,
  RequireAuth,
  SessionReady,
} from "../features/auth/components/route-guards"
import { AppLayout } from "./app-layout"
import { RootLayout } from "./root-layout"

/*
 * Pages follow the backend: anyone can browse home, itineraries, pools and hostels,
 * while creating, editing and your own profile need a login. Guests who open
 * a login-only page get the login dialog and are taken there afterwards.
 * Login and signup are dialogs over the current page, opened by ?auth=.
 */

const publicPages: RouteObject[] = [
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
      import("../features/itineraries/pages/itineraries-page").then((module) => ({
        Component: module.ItinerariesPage,
      })),
  },
  {
    path: "/itineraries/:itineraryId",
    lazy: () =>
      import("../features/itineraries/pages/itinerary-detail-page").then((module) => ({
        Component: module.ItineraryDetailPage,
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
    path: "/pools/:poolId",
    lazy: () =>
      import("../features/pools/pages/pool-detail-page").then((module) => ({
        Component: module.PoolDetailPage,
      })),
  },
  {
    path: "/hostels",
    lazy: () =>
      import("../features/hostels/pages/hostels-page").then((module) => ({
        Component: module.HostelsPage,
      })),
  },
  {
    path: "/hostels/:hostelId",
    lazy: () =>
      import("../features/hostels/pages/hostel-detail-page").then((module) => ({
        Component: module.HostelDetailPage,
      })),
  },
]

const loginOnlyPages: RouteObject[] = [
  {
    path: "/profile",
    lazy: () =>
      import("../features/profile/pages/profile-page").then((module) => ({
        Component: module.ProfilePage,
      })),
  },
  {
    path: "/itineraries/new",
    lazy: () =>
      import("../features/itineraries/pages/create-itinerary-page").then((module) => ({
        Component: module.CreateItineraryPage,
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
    path: "/hostels/new",
    lazy: () =>
      import("../features/hostels/pages/create-hostel-page").then((module) => ({
        Component: module.CreateHostelPage,
      })),
  },
]

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/login", element: <AuthRedirect view="login" /> },
      { path: "/signup", element: <AuthRedirect view="signup" /> },
      {
        // The page behind a hostel's QR code; open to everyone.
        path: "/h/:qrSlugKey",
        lazy: () =>
          import("../features/hostels/pages/hostel-board-page").then((module) => ({
            Component: module.HostelBoardPage,
          })),
      },
      {
        element: <SessionReady />,
        children: [
          {
            element: <AppLayout />,
            children: [...publicPages, { element: <RequireAuth />, children: loginOnlyPages }],
          },
        ],
      },
      {
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
])

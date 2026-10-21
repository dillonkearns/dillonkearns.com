module EventTests exposing (suite)

import Event exposing (Event)
import Expect
import Test exposing (Test, describe, test)
import Time


hour : Int
hour =
    60 * 60 * 1000


event : String -> Int -> Maybe Int -> Event
event name startMillis endMillis =
    { name = name
    , dateTimeStart = Time.millisToPosix startMillis
    , dateTimeEnd = Maybe.map Time.millisToPosix endMillis
    , location = { name = "Venue", googleMapsNameWithAddress = "Venue", webSite = Nothing }
    , bandId = Nothing
    , musicianIds = []
    , ticketUrl = Nothing
    }


now : Time.Posix
now =
    Time.millisToPosix (1000 * hour)


names : List Event -> List String
names =
    List.map .name


suite : Test
suite =
    describe "Event.upcoming"
        [ test "drops shows that already ended" <|
            \() ->
                [ event "past" (900 * hour) (Just (902 * hour))
                , event "future" (1010 * hour) (Just (1012 * hour))
                ]
                    |> Event.upcoming now
                    |> names
                    |> Expect.equal [ "future" ]
        , test "keeps a show that is in progress" <|
            \() ->
                [ event "now playing" (999 * hour) (Just (1001 * hour)) ]
                    |> Event.upcoming now
                    |> names
                    |> Expect.equal [ "now playing" ]
        , test "keeps a TBD-time show for the rest of its day" <|
            \() ->
                [ event "tbd today" (990 * hour) Nothing ]
                    |> Event.upcoming now
                    |> names
                    |> Expect.equal [ "tbd today" ]
        , test "drops a TBD-time show once its day has passed" <|
            \() ->
                [ event "tbd yesterday" (970 * hour) Nothing ]
                    |> Event.upcoming now
                    |> names
                    |> Expect.equal []
        , test "everything in the past gives an empty list" <|
            \() ->
                [ event "a" (100 * hour) (Just (102 * hour))
                , event "b" (200 * hour) Nothing
                ]
                    |> Event.upcoming now
                    |> Expect.equal []
        ]

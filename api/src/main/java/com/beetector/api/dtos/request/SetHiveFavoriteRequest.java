package com.beetector.api.dtos.request;

import jakarta.validation.constraints.NotNull;

public record SetHiveFavoriteRequest(@NotNull Boolean favorite) {
}
